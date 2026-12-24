"""一鍵流程。
  python make.py doctor                     檢查環境
  python make.py new <資料夾> [--rig 名稱]   從範本開新專案（預設 baiying-pink）
  python make.py preview <資料夾> [--silent] 配音、混音、檢查、預覽總表 sheet.jpg
  python make.py final <資料夾>              輸出 out/<名稱>.mp4 與壓縮版，再檢查成品"""
import importlib.util, os, pathlib, shutil, subprocess, sys
sys.stdout.reconfigure(encoding='utf-8')
here = pathlib.Path(__file__).resolve().parent; skill = here.parent; a = sys.argv[1:]
if len(a) < (1 if a[:1] == ['doctor'] else 2): sys.exit(__doc__)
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
d = pathlib.Path(a[1]).resolve()
def fill():
    """只有 project.json 和 scenes.js 的專案，補上引擎與角色圖"""
    import json
    for f in ('engine.js', 'page.html', 'qr.js'):
        if not (d / f).exists(): shutil.copy(skill / 'assets/template' / f, d / f)
    if not (d / 'rig').exists():
        n = json.loads((d / 'project.json').read_text('utf-8')).get('rig', 'baiying-pink'); src = skill / 'assets/rigs' / pathlib.Path(n).name
        if not src.is_dir(): sys.exit(f'沒有這個角色：{n}')
        shutil.copytree(src, d / 'rig')
if a[0] in ('preview', 'final'):
    if not (d / 'project.json').exists() or not (d / 'scenes.js').exists(): sys.exit(f'{d} 要有 project.json 和 scenes.js')
    fill()
if a[0] == 'new':
    if d.exists(): sys.exit(f'{d} 已經存在')
    rig = skill / 'assets/rigs' / (a[a.index('--rig') + 1] if '--rig' in a else 'baiying-pink')
    if not rig.is_dir(): sys.exit(f'沒有這個角色，可用 {[p.name for p in (skill / "assets/rigs").iterdir()]}')
    shutil.copytree(skill / 'assets/template', d); shutil.copytree(rig, d / 'rig'); print('建立', d, '\n接著改 project.json 和 scenes.js')
elif a[0] == 'preview':
    py('voice.py', d, *(['--silent'] if '--silent' in a else [])); py('audio.py', d); r = py('check.py', d, must=False); run('node', here / 'render.mjs', d, '--stills'); print('打開', d / 'sheet.jpg', '逐張看'); sys.exit(r)
elif a[0] == 'final':
    f = d / 'out' / (d.name + '.mp4'); py('voice.py', d); py('audio.py', d); py('check.py', d); run('node', here / 'render.mjs', d, '--out', f, '--small'); py('check.py', d, f)
else: sys.exit(__doc__)
