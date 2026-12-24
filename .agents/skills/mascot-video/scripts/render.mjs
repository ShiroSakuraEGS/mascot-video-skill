// 算圖與輸出。
//   node render.mjs <專案> --stills            每句一張＋每場開頭結尾，拼成 sheet.jpg
//   node render.mjs <專案> --stills 1.2,8.4    指定秒數
//   node render.mjs <專案> --out 影片.mp4 [--small]   全片；--small 另做壓縮版
//     --keep 留下 frames/；之後改了第 N 秒以後的內容，加 --from N 只重算那之後的畫面（N 之前必須完全沒變）
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path';
const args = process.argv.slice(2), root = path.resolve(args[0]), opt = (n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; };
const P = JSON.parse(fs.readFileSync(root + '/project.json')), TL = JSON.parse(fs.readFileSync(root + '/timeline.json')), total = Math.round(TL.dur * P.fps);
const die = (m) => { console.error(m); process.exit(1); };
function chrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = [process.env.LOCALAPPDATA && process.env.LOCALAPPDATA + '/ms-playwright', os.homedir() + '/.cache/ms-playwright', os.homedir() + '/Library/Caches/ms-playwright'].filter((d) => d && fs.existsSync(d));
  for (const d of base) for (const v of fs.readdirSync(d).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse()) for (const s of fs.readdirSync(`${d}/${v}`)) for (const e of ['chrome-headless-shell.exe', 'chrome-headless-shell', 'headless_shell']) if (fs.existsSync(`${d}/${v}/${s}/${e}`)) return `${d}/${v}/${s}/${e}`;
  for (const f of ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']) if (fs.existsSync(f)) return f;
  die('找不到 Chrome：用環境變數 CHROME 指定路徑');
}
const stills = opt('--stills'), out = opt('--out'); if (!stills && typeof out !== 'string') die('需要 --stills 或 --out <檔名>');
const dir = stills ? 'stills' : 'frames', first = !stills && opt('--from') ? Math.max(0, Math.floor(+opt('--from') * P.fps)) : 0; if (!(first < total)) die('--from 要是影片長度以內的秒數');
const num = (f) => parseInt(f.slice(1));
if (first) { const had = fs.existsSync(`${root}/frames`) ? fs.readdirSync(`${root}/frames`) : []; if (had.filter((f) => num(f) < first).length !== first) die('沒有上次留下的畫面，先用 --keep 算一次全片'); for (const f of had) if (num(f) >= first) fs.rmSync(`${root}/frames/${f}`); } else { fs.rmSync(`${root}/${dir}`, { recursive: true, force: true }); fs.mkdirSync(`${root}/${dir}`); }
let jobs;
if (stills) {
  const ts = typeof stills === 'string' ? stills.split(',').map(Number) : TL.scenes.flatMap((s) => [s.start + 0.35, ...s.lines.map((l) => l.start + l.dur * 0.9), s.end - 0.3]);
  jobs = [`n=${[...new Set(ts.map((t) => Math.min(total - 1, Math.max(0, Math.round(t * P.fps)))))].join(',')}`];
} else { const w = +process.env.WORKERS || Math.max(1, Math.min(5, os.cpus().length - 3)), n = Math.ceil((total - first) / w); jobs = Array.from({ length: w }, (_, i) => `a=${Math.min(total, first + i * n)}&b=${Math.min(total, first + (i + 1) * n)}`); }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' };
const kids = [], profiles = []; let left = jobs.length, finish; const all = new Promise((r) => (finish = r));
const cleanup = () => { kids.forEach((k) => k.kill()); };
process.on('exit', cleanup);
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.resolve(root, '.' + p);
  if (!f.startsWith(root + path.sep)) { r.writeHead(403); return r.end(); }
  if (q.method === 'POST') { const b = []; q.on('data', (c) => b.push(c)); q.on('end', () => { const d = Buffer.concat(b); if (p.startsWith('/log/')) { const s = d.toString(); if (s.startsWith('ERR')) die(s); if (!--left) finish(); } else if (path.dirname(f) === path.join(root, dir)) fs.writeFileSync(f, d); r.end(); }); return; }
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const exe = chrome(), t0 = Date.now();
jobs.forEach((j, i) => { const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'mascot-')); profiles.push(prof); const k = spawn(exe, ['--headless', '--no-first-run', '--disable-gpu-sandbox', ...(process.getuid?.() === 0 || process.env.CHROME_NO_SANDBOX ? ['--no-sandbox', '--disable-dev-shm-usage'] : []), `--user-data-dir=${prof}`, '--remote-debugging-port=0', `http://127.0.0.1:${server.address().port}/page.html?to=${dir}&w=${i}&${j}`], { stdio: 'ignore' }); k.on('exit', (c) => { if (left && !k.killed) die('瀏覽器提早結束 ' + c); }); kids.push(k); });
let seen = -1; const watch = setInterval(() => { const n = fs.readdirSync(`${root}/${dir}`).length; if (n === seen) die(`45 秒沒有新畫面，停在 ${n} 張`); seen = n; if (!stills) console.log(`${n}/${total}`); }, 45000);
await all; clearInterval(watch); cleanup(); server.close(); await new Promise((r) => setTimeout(r, 400)); for (const p of profiles) try { fs.rmSync(p, { recursive: true, force: true }); } catch {}
const ff = (a) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-y', ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }); if (r.status) die(r.stderr.slice(-1500)); return r.stderr; };
const sheet = (input, n, vf, file) => { const c = Math.min(n, P.width > P.height ? 4 : 8); ff([...input, '-vf', `${vf}scale=${P.width > P.height ? 480 : 240}:-2,tile=${c}x${Math.ceil(n / c)}:padding=6`, '-frames:v', '1', '-update', '1', file]); };
const files = fs.readdirSync(`${root}/${dir}`).sort(); console.log(`${files.length} 張，${((Date.now() - t0) / 1000).toFixed(0)} 秒`);
if (stills) {
  fs.writeFileSync(`${root}/stills/list.txt`, files.map((f) => `file '${f}'`).join('\n')); sheet(['-f', 'concat', '-i', 'stills/list.txt'], files.length, '', 'sheet.jpg'); console.log('sheet.jpg 時間：' + files.map((f) => (parseInt(f.slice(1)) / P.fps).toFixed(1)).join(' ')); process.exit();
}
if (files.length !== total) die(`少了畫面：${files.length}/${total}`);
const mp4 = path.resolve(out); fs.mkdirSync(path.dirname(mp4), { recursive: true }); const enc = (crf, preset, ab, file) => new Promise((ok) => { let e = ''; const k = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(P.fps), '-i', 'frames/f%05d.jpg', '-i', 'mix.wav', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-af', TL.silent && !P.music?.file ? 'anull' : 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', ab, '-ar', '48000', '-movflags', '+faststart', '-t', String(total / P.fps), file], { cwd: root, stdio: ['ignore', 'ignore', 'pipe'] }); k.stderr.on('data', (d) => (e += d)); k.on('exit', (c) => (c ? die(e) : ok())); });
const made = [mp4], work = [enc(18, 'fast', '192k', mp4)];
if (opt('--small')) { const s = mp4.replace(/\.mp4$/i, '-壓縮版.mp4'); work.push(enc(28, 'medium', '128k', s)); made.push(s); }
await Promise.all(work);
for (const f of made) {
  const i = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,width,height,nb_read_packets:format=duration,size', '-of', 'json', f], { encoding: 'utf8' }).stdout), v = i.streams.find((s) => s.codec_type === 'video');
  const l = ff(['-i', f, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-']).split('Summary:').pop();
  console.log(`${path.basename(f)}  ${v.width}x${v.height}  ${v.nb_read_packets}/${total} 格  ${(+i.format.duration).toFixed(1)} 秒  ${(i.format.size / 1e6).toFixed(1)} MB  響度 ${l.match(/I:\s+(\S+)/)?.[1]} LUFS  峰值 ${l.match(/Peak:\s+(\S+)/)?.[1]} dBFS`);
}
sheet(['-i', mp4], 24, `select='not(mod(n\\,${Math.max(1, Math.floor(total / 24))}))',`, 'final.jpg'); if (!opt('--keep')) fs.rmSync(`${root}/frames`, { recursive: true, force: true });
console.log(`檢查總表 ${root}${path.sep}final.jpg，全部 ${((Date.now() - t0) / 1000).toFixed(0)} 秒`); process.exit();
