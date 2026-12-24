"""一鍵流程。
  python make.py doctor                     檢查環境
  python make.py rigs                       列出內附角色
  python make.py new <資料夾> --rig 角色      用內附角色開新專案
  python make.py new <資料夾> --image 去背圖.png --name 角色名 --eyes x,y --chin y
                                            用一張角色圖開新專案；座標是圖上的像素，兩眼中間和下巴
  python make.py preview <資料夾> [--silent] 配音、混音、檢查、預覽總表 sheet.jpg
  python make.py final <資料夾>              輸出 out/<名稱>.mp4 與壓縮版，再檢查成品"""
import importlib.util, json, os, pathlib, re, shutil, subprocess, sys
sys.stdout.reconfigure(encoding='utf-8')
here = pathlib.Path(__file__).resolve().parent; skill = here.parent; rigs = skill / 'assets/rigs'; a = sys.argv[1:]
opt = lambda n: a[a.index(n) + 1] if n in a[:-1] else None
names = lambda: sorted(p.name for p in rigs.iterdir() if p.is_dir())
if len(a) < (1 if a[:1] in (['doctor'], ['rigs']) else 2): sys.exit(__doc__)
def run(*c, must=True):
    print('→', pathlib.Path(c[1]).name, *c[3:], flush=True); r = subprocess.run([str(x) for x in c]).returncode
    if r and must: sys.exit(r)
    return r
py = lambda n, *x, **k: run(sys.executable, here / n, *x, **k)
if a[0] == 'doctor':
    key = bool(os.environ.get('FISH_API_KEY')) or (pathlib.Path.home() / '.fish-audio-key').exists()
    need = {'ffmpeg': shutil.which('ffmpeg'), 'ffprobe': shutil.which('ffprobe'), 'node': shutil.which('node'), 'numpy（pip install numpy）': importlib.util.find_spec('numpy')}
    for k, v in need.items(): print('✓' if v else '✗ 缺少', k)
    print('✓' if key else '！沒有', 'Fish Audio 金鑰', '' if key else '：可用 --silent 預覽、自己錄音，或交給 GitHub Actions'); print('✓' if importlib.util.find_spec('cv2') else '！沒有', 'opencv（選用，檢查 QR）'); print('Chrome 會在算圖時尋找；找不到就設環境變數 CHROME')
    sys.exit(not all(need.values()))
if a[0] == 'rigs': print(*names(), sep='\n'); sys.exit()
d = pathlib.Path(a[1]).resolve()
def single(img, name, eyes, chin):
    """一張去背圖 → rig.json。鏡位由眼睛和下巴的位置算出來"""
    if not img.is_file() or not name or not eyes or not chin: sys.exit(f'找不到角色圖 {img}，或缺少名字、眼睛 x,y、下巴 y')
    w, h, fmt = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height,pix_fmt', '-of', 'csv=p=0', str(img)], capture_output=True, text=True, check=True).stdout.strip().split(',')[:3]
    w, h = int(w), int(h); (x, y), chin = map(float, eyes), float(chin)
    if not (0 < x < w and 0 < y < chin < h): sys.exit(f'座標不對：圖是 {w}×{h}，下巴要在眼睛下方')
    if not re.search('rgba|argb|bgra|abgr|yuva|gbrap|pal8|ya', fmt): print('！這張圖沒有透明背景，會看到方框；請先去背')
    K = max(1080 / w, 1920 / h); n = chin - y
    z = lambda px, lo: round(max(lo, px / (K * n)), 3)                       # px：畫面上眼睛到下巴的距離
    at = lambda q, s, py: [round(x), round(q + (960 - py) / (K * s)), s]     # 讓 q 這個高度落在畫面的 py
    f, b = z(290, 1.15), z(225, 1)
    e = round(min(1.8, max(z(225, 1), 1130 / (K * (h - chin)))), 3)          # 放大到圖下方有足夠空間，下巴才能移到片尾卡上面
    up = lambda s, py: min(py, 1230 - n * K * s)                             # 頭很大時往上移，下巴不碰到字幕
    (d / 'rig').mkdir(); shutil.copy(img, d / 'rig' / ('char' + img.suffix.lower()))
    (d / 'rig/rig.json').write_text(json.dumps({'name': name, 'size': [w, h], 'neck': [round(x), round(chin)], 'views': {'face': at(y, f, up(f, 790)), 'bust': at(y, b, up(b, 760)), 'list': at(y, b, 700), 'full': [w // 2, h // 2, 1], 'end': at(chin, e, 790)}, 'layers': [{'src': 'char' + img.suffix.lower(), 'box': [0, 0, w, h], 'motion': 'whole'}]}, ensure_ascii=False, indent=1), 'utf-8')
    (d / 'rig/character.json').write_text(json.dumps({'speaker': name}, ensure_ascii=False), 'utf-8')
def fill():
    """補上引擎、角色圖，以及 project.json 裡沒寫的角色設定（名字、聲音、配色、背景）"""
    for f in ('engine.js', 'page.html', 'qr.js'):
        if not (d / f).exists(): shutil.copy(skill / 'assets/template' / f, d / f)
    P = json.loads((d / 'project.json').read_text('utf-8')); before = json.dumps(P)
    ch = P.get('character')
    if not (d / 'rig').exists() and ch: single(d / pathlib.Path(ch.get('image') or '?').name, ch.get('name'), ch.get('eyes'), ch.get('chin'))
    if not (d / 'rig').exists():
        src = rigs / pathlib.Path(P.get('rig') or '?').name
        if not src.is_dir(): sys.exit(f"沒有指定角色。請問使用者要用哪個角色，再填 project.json 的 rig（內附 {names()}），或用 new --image 放新角色")
        shutil.copytree(src, d / 'rig')
    f = d / 'rig/character.json'; c = json.loads(f.read_text('utf-8')) if f.exists() else {}
    for k in ('speaker', 'voice', 'theme', 'background'):
        if not P.get(k) and c.get(k): P[k] = c[k]
    P['images'] = {**c.get('images', {}), **P.get('images', {})}; P.setdefault('voice', {})
    if not P.get('theme'): P['theme'] = json.loads((skill / 'assets/theme.json').read_text('utf-8'))
    if json.dumps(P) != before: (d / 'project.json').write_text(json.dumps(P, ensure_ascii=False, indent=1) + '\n', 'utf-8')
    return P, c
if a[0] in ('preview', 'final'):
    if not (d / 'project.json').exists() or not (d / 'scenes.js').exists(): sys.exit(f'{d} 要有 project.json 和 scenes.js')
    fill()
if a[0] == 'new':
    if d.exists(): sys.exit(f'{d} 已經存在')
    rig = rigs / pathlib.Path(opt('--rig') or '?').name
    if not opt('--image') and not rig.is_dir(): sys.exit(f'要指定角色：--rig {" 或 ".join(names())}，或 --image 角色圖。使用者沒說就先問，不要自己選')
    d.mkdir(parents=True)
    try:
        if opt('--image'): single(pathlib.Path(opt('--image')), opt('--name'), (opt('--eyes') or '').split(',') if ',' in (opt('--eyes') or '') else None, opt('--chin'))
        shutil.copytree(skill / 'assets/template', d, dirs_exist_ok=True)
        if not opt('--image'): p = d / 'project.json'; P = json.loads(p.read_text('utf-8')); P['rig'] = rig.name; p.write_text(json.dumps(P, ensure_ascii=False), 'utf-8')
        P, c = fill()
    except BaseException: shutil.rmtree(d); raise
    if c.get('logo'): P['scenes'].insert(0, {'id': 'logo', 'logo': c['logo'], 'character': False, 'hold': 1.5, 'lines': [], 'sfx': [['pop', .08], ['jingle', .3]]})
    (d / 'project.json').write_text(json.dumps(P, ensure_ascii=False, indent=1) + '\n', 'utf-8')
    print('建立', d, '\n接著改 project.json 和 scenes.js' + ('，並先讀 rig/CHARACTER.md' if (d / 'rig/CHARACTER.md').exists() else '') + ('' if P['voice'].get('id') else '\n還沒有聲音：請使用者選一個，填進 voice'))
elif a[0] == 'preview':
    py('voice.py', d, *(['--silent'] if '--silent' in a else [])); py('audio.py', d); r = py('check.py', d, must=False); run('node', here / 'render.mjs', d, '--stills'); print('打開', d / 'sheet.jpg', '逐張看'); sys.exit(r)
elif a[0] == 'final':
    f = d / 'out' / (d.name + '.mp4'); py('voice.py', d); py('audio.py', d); py('check.py', d); run('node', here / 'render.mjs', d, '--out', f, '--small'); py('check.py', d, f)
else: sys.exit(__doc__)
