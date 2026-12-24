"""混音：配音＋音效＋音樂（說話時音樂自動變小）。用法：python audio.py <專案> → mix.wav"""
import json, pathlib, subprocess, sys, wave
import numpy as np
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(sys.argv[1]); P = json.loads((root / 'project.json').read_text('utf-8')); TL = json.loads((root / 'timeline.json').read_text('utf-8'))
SR = 44100; D = TL['dur']; N = int(SR * D); v = np.zeros(N); fx = np.zeros(N)
def rd(f, ss=0, ch=1):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ss), '-i', str(f), '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, ch).astype(float)
def put(b, x, t):
    i = max(0, int(t * SR)); n = min(len(x), N - i)
    if n > 0: b[i:i + n] += x[:n]
def tone(f, d, g, tri):
    t = np.arange(int(SR * d)) / SR; w = np.sin(2 * np.pi * f * t); w = 2 / np.pi * np.arcsin(w) if tri else w
    return g * w * np.minimum(1, t / .005) * np.exp(-t * 7 / d)
rs = np.random.default_rng(3)
SFX = {  # (頻率, 延遲, 長度, 音量)
    'pop': ([(660, 0, .14, .2), (990, .05, .18, .15)], True), 'drop': ([(520, 0, .1, .16), (880, .05, .16, .12)], False),
    'jingle': ([(f, i * .06, .5, .12) for i, f in enumerate((2637, 3136, 3951, 3520))], True),
    'done': ([(f, i * .09, 1, .14) for i, f in enumerate((1047, 1319, 1568, 2093))], False),
    'wonder': ([(392, 0, .5, .14), (554, .12, .7, .14), (784, .24, .9, .1)], True)}
def sfx(name, t):
    if name == 'whoosh':
        n = int(.45 * SR); return put(fx, np.diff(rs.normal(size=n + 1)) * np.sin(np.pi * np.linspace(0, 1, n)) ** 3 * .07, t - .24)
    if name not in SFX: sys.exit(f'沒有這個音效：{name}，可用 {list(SFX)} whoosh')
    for f, o, d, g in SFX[name][0]: put(fx, tone(f, d, g, SFX[name][1]), t + o)
for s, tl in zip(P['scenes'], TL['scenes']):
    if tl['start']: sfx('whoosh', tl['start'])
    for l in tl['lines']:
        if not TL.get('silent') and not l.get('mute'): put(v, rd(root / f"voice/{l['id']}.wav")[:, 0], l['start'])
    for name, at in s.get('sfx', []): sfx(name, tl['start'] + at)
# 對嘴型用：每秒 60 格的音量，0–1
w = SR // 60; e = np.sqrt(np.add.reduceat(v ** 2, np.arange(0, N, w)) / w); e = np.convolve(e, [.25, .5, .25], 'same')
(root / 'mouth.json').write_text(json.dumps([round(float(x), 2) for x in np.clip(e / (np.percentile(e[e > .01], 88) if (e > .01).any() else 1), 0, 1)]))
M = P.get('music') or {}; m = np.zeros((N, 2))
if M.get('file'):
    # end＝音樂檔裡要對齊影片結尾的秒數，讓曲子自然收尾；沒給就從 start 開始
    m = rd(root / M['file'], max(0, M['end'] - D) if M.get('end') else M.get('start', 0), 2)[:N]
    if len(m) < N: print(f'注意：音樂只有 {len(m)/SR:.1f} 秒，後面會沒有音樂'); m = np.pad(m, ((0, N - len(m)), (0, 0)))
    c = np.cumsum(np.r_[0, (np.abs(v) > .012).astype(float)]); w = int(.35 * SR); i = np.arange(N)
    env = (c[np.minimum(N, i + w // 2)] - c[np.maximum(0, i - w // 2)]) / w
    m = m * ((1 - .62 * np.clip(env * 2.2, 0, 1)) * np.minimum(1, i / SR / .15) * np.minimum(1, (N - i) / SR / .5))[:, None]
mix = m * M.get('gain', .8) + v[:, None] + fx[:, None] * .55
with wave.open(str(root / 'mix.wav'), 'wb') as o:
    o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(mix / max(1, np.abs(mix).max() / .95), -1, 1) * 32767).astype('<i2').tobytes())
print('mix.wav', round(D, 2), 's')
