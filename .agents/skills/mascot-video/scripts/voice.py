"""配音與時間軸。用法：python voice.py <專案> [--check] [--silent]
每句先找 voice/raw/<id>.mp3|wav（使用者自己錄的檔案放這裡並在 project.json 標 "recorded": true），
沒有才呼叫 Fish Audio；只重做改過的句子。最後照實際聲音長度寫出 timeline.json。
金鑰只從 ~/.fish-audio-key 或 FISH_API_KEY 讀，不印出、不寫進專案。"""
import concurrent.futures as cf, hashlib, json, os, pathlib, subprocess, sys, urllib.error, urllib.request, uuid
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(sys.argv[1]); P = json.loads((root / 'project.json').read_text('utf-8'))
raw, out = root / 'voice/raw', root / 'voice'; raw.mkdir(parents=True, exist_ok=True)
CHECK, SILENT = '--check' in sys.argv, '--silent' in sys.argv
lines = [l for s in P['scenes'] for l in s['lines']]
ids = [l['id'] for l in lines]
if len(set(ids)) != len(ids): sys.exit('line id 重複')

def key():
    f = pathlib.Path.home() / '.fish-audio-key'
    k = os.environ.get('FISH_API_KEY') or (f.read_text('utf-8') if f.exists() else '')
    if not k.strip(): sys.exit('找不到 Fish Audio 金鑰：請使用者自己存到 ~/.fish-audio-key，或改用 --silent／自己錄音')
    return k.strip()

def call(url, data, headers):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=data, headers={'Authorization': 'Bearer ' + key(), **headers}), timeout=120) as r: return r.read()
    except urllib.error.HTTPError as e: raise RuntimeError(f'Fish Audio {e.code}: {e.read()[:300].decode(errors="replace")}') from None

def tts(l):
    v = P['voice']
    if not v.get('id') and not l.get('recorded') and not l.get('mute'): sys.exit('project.json 沒有 voice.id：請使用者選聲音（fish.audio 上該聲音網址最後一段），或自己錄音、先用 --silent')
    say = l.get('say') or ''.join(l['text'])
    f, h = raw / (l['id'] + '.mp3'), raw / (l['id'] + '.hash')
    if l.get('mute'): return
    if l.get('recorded'):
        if not any((raw / (l['id'] + x)).exists() for x in ('.mp3', '.wav')): sys.exit('缺錄音：' + l['id'])
        return
    sig = hashlib.sha1(json.dumps([say, {k: x for k, x in v.items() if k not in ('tempo', 'pause')}], ensure_ascii=False).encode()).hexdigest()
    if f.exists() and h.exists() and h.read_text() == sig: return
    f.write_bytes(call('https://api.fish.audio/v1/tts', json.dumps({'text': say, 'reference_id': v['id'], 'format': 'mp3', 'mp3_bitrate': 128, 'normalize': True, 'latency': 'normal', 'prosody': {'speed': v.get('speed', 1)}}).encode(), {'Content-Type': 'application/json', 'model': v['model']}))
    h.write_text(sig); print('tts', l['id'], say)

def trim(l):
    if l.get('mute'): return l['mute']
    src = next(p for p in (raw / (l['id'] + '.wav'), raw / (l['id'] + '.mp3')) if p.exists()); dst = out / (l['id'] + '.wav')
    cut = 'silenceremove=start_periods=1:start_threshold=-45dB'
    # tempo：不變調加快；pause：句子中間的停頓最多留幾秒
    v = P['voice']; tight = (f"silenceremove=stop_periods=-1:stop_duration={v['pause']}:stop_threshold=-40dB," if v.get('pause') else '') + (f"atempo={v['tempo']}," if v.get('tempo') else '')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', f'{cut},areverse,{cut},areverse,{tight}loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '44100', dst], check=True)
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst], capture_output=True, text=True, check=True).stdout)

def asr(l):
    if l.get('mute'): return '（只有字幕）'
    b = uuid.uuid4().hex
    d = (f'--{b}\r\nContent-Disposition: form-data; name="language"\r\n\r\nzh\r\n--{b}\r\nContent-Disposition: form-data; name="audio"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n').encode() + (out / (l['id'] + '.wav')).read_bytes() + f'\r\n--{b}--\r\n'.encode()
    try: return json.loads(call('https://api.fish.audio/v1/asr', d, {'Content-Type': 'multipart/form-data; boundary=' + b})).get('text')
    except RuntimeError as e: return f'（無法辨識，請用聽的確認：{e}）'

with cf.ThreadPoolExecutor(3) as ex:
    if SILENT: durs = [l.get('mute') or max(1.2, len(l.get('say') or ''.join(l['text'])) / 4.2) for l in lines]
    else:
        try: list(ex.map(tts, lines))
        except RuntimeError as e: sys.exit(str(e))
        durs = list(ex.map(trim, lines))
    heard = list(ex.map(asr, lines)) if CHECK and not SILENT else []
dur = dict(zip(ids, durs)); t = 0; scenes = []
for s in P['scenes']:
    a = t; t += s.get('lead', 0.2 if a else 0.1); L = []
    for l in s['lines']:
        L.append({'id': l['id'], 'start': round(t, 3), 'dur': round(dur[l['id']], 3), **({'mute': True} if l.get('mute') else {})}); t += dur[l['id']] + l.get('gap', 0.3)
    t = max(t + s.get('hold', 0.1), a + s.get('min', 0)); scenes.append({'id': s['id'], 'start': round(a, 3), 'end': round(t, 3), 'lines': L})
(root / 'timeline.json').write_text(json.dumps({'dur': round(t, 3), 'silent': SILENT, 'scenes': scenes}, ensure_ascii=False, indent=1), 'utf-8')
for s in scenes: print(f"{s['start']:6.2f}–{s['end']:6.2f}  {s['id']}  " + '  '.join(f"{l['id']}@{l['start']:.2f}({l['dur']:.2f}s)" for l in s['lines']))
print('total', round(t, 2), 's')
for l, h in zip(lines, heard): print(l['id'], '原稿', l.get('say') or ''.join(l['text']), '\n   聽到', h)
