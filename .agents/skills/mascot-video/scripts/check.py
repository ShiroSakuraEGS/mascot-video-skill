"""品質檢查。python check.py <專案> [影片.mp4]
沒給影片時檢查設定與聲音；給了影片再檢查成品。有任何 ✗ 就以代碼 1 結束，修好才能交付。"""
import json, pathlib, re, subprocess, sys, unicodedata, wave
import numpy as np
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(sys.argv[1]); P = json.loads((root / 'project.json').read_text('utf-8')); JS = (root / 'scenes.js').read_text('utf-8'); RIG = json.loads((root / 'rig/rig.json').read_text('utf-8'))
rows = []; bad = lambda m: rows.append(('✗', m)); warn = lambda m: rows.append(('！', m)); ok = lambda m: rows.append(('✓', m))
def test(c, good, fail, f=bad): ok(good) if c else f(fail)
lines = [l for s in P['scenes'] for l in s['lines']]
test(P.get('speaker'), '有角色名字', '沒有 speaker，請問使用者角色叫什麼')
# 表情
if RIG.get('module'):
    js = (root / 'rig' / RIG['module']).read_text('utf-8'); blk = js[js.index('export const FACES'):]; blk = blk[:blk.index('\n};')]; faces = set(re.findall(r'(\w+): \{', blk))
else: faces = {f for l in RIG['layers'] for f in l.get('faces', {})}
if faces:
    used = [f for l in lines for f in [l.get('face'), *[x[1] for x in l.get('swap', [])]] if f]; miss = sorted(set(used) - faces)
    none = [l['id'] for l in lines if not l.get('face')]; test(not none, '每句都有表情', f'沒填表情：{none}，可用 {sorted(faces)}')
    test(not miss, f'表情都存在（用了 {len(set(used))} 種）', f'角色沒有這些表情：{miss}，可用 {sorted(faces)}')
    test(len(set(used)) >= min(3, len(faces), len(lines)), '表情有變化', '表情太單調，至少用 3 種', warn)
# 字幕
width = lambda s: sum(1 if unicodedata.east_asian_width(c) in 'WF' else .55 for c in s)
long = [(l['id'], t) for l in lines for t in l.get('text', []) if width(t) > 15]; many = [l['id'] for l in lines if len(l.get('text', [])) > 2]
test(not long and not many, '字幕長度適中', f'字幕太長（每行約 13 字、最多 2 行）：{long + many}')
emo = [l['id'] for l in lines if re.search('[\U0001F000-\U0001FAFF]', ''.join(l.get('text', [])))]; test(not emo, '字幕沒有 emoji', f'字幕有 emoji，每台電腦畫出來不同，建議改用 貼紙：{emo}', warn)
nosay = [l['id'] for l in lines if not l.get('say') and not l.get('recorded') and not l.get('mute')]; test(not nosay, '每句都有 say', f'缺少 say（給配音念的簡體文字）：{nosay}')
trad = [l['id'] for l in lines if re.search('[這們說話個來時對還沒會為麼聽讓點過開關東給體實發現學習覺]', l.get('say') or '')]; test(not trad, 'say 是簡體', f'say 要用簡體，念得比較準：{trad}', warn)
ph = [w for w in ('開場第一句', '重點的台詞', '開場大字', '片尾標題', '结尾的台词') if w in JS + json.dumps(P, ensure_ascii=False)]; test(not ph, '範本文字都換掉了', f'還留著範本文字：{ph}')
# 畫面規則
rnd = re.findall(r'Math\.random|Date\.now|new Date|performance\.now|setTimeout', JS); test(not rnd, 'scenes.js 只依時間作畫', f'scenes.js 不能用 {set(rnd)}，接縫會跳動；隨機請用 ui.rng(固定數字)')
def lum(h): return sum(w * (c / 12.92 if c <= .03928 else ((c + .055) / 1.055) ** 2.4) for w, c in zip((.2126, .7152, .0722), (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))))
C = P['theme']['colors']
for a, b in (('ink', 'panel'), ('muted', 'panel'), ('soft', 'ink')):
    x, y = sorted((lum(C[a]), lum(C[b]))); test((y + .05) / (x + .05) >= 4.5, f'{a}/{b} 對比足夠', f'{a} 放在 {b} 上看不清楚，對比 {(y + .05) / (x + .05):.1f}，要 4.5 以上')
# 時間
if (root / 'timeline.json').exists():
    TL = json.loads((root / 'timeline.json').read_text('utf-8')); D = TL['dur']; test(10 <= D <= 60, f'片長 {D:.1f} 秒', f'片長 {D:.1f} 秒，社群短片建議 15–60 秒', warn)
    test([s['id'] for s in TL['scenes']] == [s['id'] for s in P['scenes']], '時間軸與腳本一致', '時間軸過期，重跑 voice.py')
    seen = next((t['start'] for s, t in zip(P['scenes'], TL['scenes']) if s.get('character') is not False), None)
    test(seen is not None and seen <= 2.5, '角色在 2.5 秒內出現', '開場太慢，角色要在 2.5 秒內出現', warn); test(P['scenes'][-1].get('hold', 0) >= 2, '片尾有停留', '片尾 hold 至少 2 秒，才來得及看完或掃 QR', warn)
    if TL['silent']: warn('還沒有配音（--silent），不能當成品交付')
    elif (root / 'mix.wav').exists():
        SR = 44100; rd = lambda f: wave.open(str(f)); w = rd(root / 'mix.wav'); m = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).mean(1) / 32767; v = np.zeros(len(m))
        test(abs(len(m) / SR - D) < .1, '混音長度正確', '混音過期，重跑 audio.py')
        for s in TL['scenes']:
            for l in s['lines']:
                if l.get('mute'): continue
                a = rd(root / f"voice/{l['id']}.wav"); x = np.frombuffer(a.readframes(a.getnframes()), '<i2') / 32767; i = int(l['start'] * SR); x = x[:max(0, len(v) - i)]; v[i:i + len(x)] += x
        if P.get('music', {}).get('file') and v.any():
            gain = float(m @ v / (v @ v)); on = np.convolve(np.abs(v) > .01, np.ones(4410) / 4410, 'same') > .5; db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); gap = db(gain * v[on]) - db((m - gain * v)[on])
            test(8 <= gap <= 15, f'說話時音樂低 {gap:.0f} dB', f'說話時音樂低 {gap:.0f} dB，要在 8–15（約 11 最好），調整 music.gain')
        elif not P.get('music', {}).get('file'): warn('沒有背景音樂；請向使用者要音樂檔')
# 成品
if len(sys.argv) > 2:
    f = sys.argv[2]; i = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,width,height,nb_read_packets:format=duration', '-of', 'json', f], capture_output=True, text=True, check=True).stdout); st = {s['codec_type']: s for s in i['streams']}; vs = st['video']
    test((vs['width'], vs['height']) == (P['width'], P['height']) and int(vs['nb_read_packets']) == round(D * P['fps']) and 'audio' in st, f"{vs['width']}×{vs['height']}，{vs['nb_read_packets']} 格，有聲音", '尺寸、格數或聲音不對')
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr.split('Summary:')[-1]; I, pk = float(re.search(r'I:\s+(\S+)', e)[1]), float(re.search(r'Peak:\s+(\S+)', e)[1])
    test(-15.5 <= I <= -12.5 and pk <= -.5, f'響度 {I} LUFS、峰值 {pk} dBFS', f'響度 {I} LUFS、峰值 {pk} dBFS，目標 −14／低於 −0.5')
    urls = set(re.findall(r"url: '(http[^']+)'", JS))
    if urls:
        try:
            import cv2
            cap = cv2.VideoCapture(f); found = set()
            for back in (.4, .8, 1.2, 1.6): cap.set(cv2.CAP_PROP_POS_MSEC, (D - back) * 1000); g, im = cap.read(); found |= {cv2.QRCodeDetector().detectAndDecode(im)[0]} if g else set()
            test(urls <= found, 'QR 掃得到且網址正確', f'片尾 QR 掃不到 {urls - found}')
        except ImportError: warn('沒裝 opencv，QR 沒檢查：pip install opencv-python-headless')
rep = '\n'.join(f'{a} {b}' for a, b in rows); print(rep); fails = sum(a == '✗' for a, _ in rows)
print(f'\n{"有 " + str(fails) + " 項要修" if fails else "機器檢查通過"}。畫面仍要自己打開總表逐張看，標準在 references/quality.md'); sys.exit(bool(fails))
