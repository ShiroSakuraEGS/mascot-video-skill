// 共用引擎：角色動作、鏡頭、對話框、特效、逐格輸出。每支影片只改 project.json 與 scenes.js。
// 畫面只由時間 t 決定，不用計時器或 Math.random，這樣多個瀏覽器分段算圖才接得起來。
import { qr } from './qr.js';
const json = (u) => fetch(u).then((r) => { if (!r.ok) throw Error('missing ' + u); return r.json(); });
const P = await json('/project.json'), TL = await json('/timeline.json'), RIG = await json('/rig/rig.json');
const W = P.width, H = P.height, FPS = P.fps, [SW, SH] = RIG.size, SIDE = W > H;
const U = Math.min(W, H) / 1080;                       // 介面尺寸單位
const K = SIDE ? (H / SH) * 1.35 : Math.max(W / SW, H / SH);
const CX = SIDE ? W * 0.74 : W / 2;                    // 橫式：角色靠右，對話在左
const T = P.theme, C = T.colors, SANS = `"${T.font}","Microsoft JhengHei",sans-serif`, PIX = `"${T.pixelFont}",monospace`;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const g = cv.getContext('2d'), tc = document.createElement('canvas'); tc.width = W; tc.height = H; const tg = tc.getContext('2d');
const imgs = {};
const MOD = RIG.module ? await import('/rig/' + RIG.module) : null;     // 五官即時組合的角色才有
const ENV = P.voice && !TL.silent ? await fetch('/mouth.json').then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
// 嘴巴張開程度：照配音音量；還沒配音時用固定節奏代替
const mouthAt = (t) => { if (ENV) return ENV[Math.round(t * 60)] || 0; const on = TL.scenes.some((s) => s.lines.some((l) => !l.mute && t >= l.start && t < l.start + l.dur)); return on ? 0.5 + 0.5 * Math.sin(t * 24) : 0; };

export const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const mix = (a, b, k) => a + (b - a) * k;
export const back = (x) => { x = clamp(x); return 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); };

/* ---------- 飄落物 ---------- */
const R = rng(P.seed || 77);
const bits = Array.from({ length: 90 }, () => { const f = R() < 0.25; return { x: R() * W, y: R() * H, r: (f ? 6 + R() * 7 : 2.5 + R() * 4) * U, v: (f ? 75 + R() * 60 : 32 + R() * 40) * U, d: R() * 6.28, f }; });
function particles(t, front) {
  const kind = T.particles; if (!kind || kind === 'none') return;
  const up = kind === 'bubbles' ? -1 : 1, span = H + 80;
  g.save(); g.fillStyle = g.strokeStyle = C.particle || '#fff'; g.lineWidth = 2 * U;
  for (const b of bits) {
    if (b.f !== front) continue;
    const y = kind === 'stars' ? b.y : (((b.y + up * b.v * t) % span) + span) % span - 40, x = b.x + Math.sin(t * 0.8 + b.d) * 12 * U;
    g.globalAlpha = kind === 'stars' ? 0.25 + 0.6 * Math.abs(Math.sin(t * 1.3 + b.d)) : front ? 0.85 : 0.55;
    g.beginPath();
    if (kind === 'petals') { g.save(); g.translate(x, y); g.rotate(t * 1.1 + b.d); g.scale(1, 0.35 + 0.5 * Math.abs(Math.cos(t * 1.7 + b.d))); g.ellipse(0, 0, b.r * 1.9, b.r, 0, 0, 6.29); g.fill(); g.restore(); continue; }
    if (kind === 'stars') { for (let j = 0; j < 8; j++) { const r = b.r * (j % 2 ? 0.35 : 1.9), a = (j / 8) * 6.283; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); continue; }
    g.arc(x, y, b.r * (kind === 'bubbles' ? 1.8 : 1), 0, 6.29); kind === 'bubbles' ? g.stroke() : g.fill();
  }
  g.restore();
}

/* ---------- 背景 ---------- */
const scenery = () => P.scenery !== false && !SIDE;
function backdrop(t) {
  if (imgs.__bg) { const i = imgs.__bg, s = Math.max(W / i.width, H / i.height) * 1.05; g.drawImage(i, W / 2 - (i.width * s) / 2 + Math.sin(t * 0.5) * 9 * U, H / 2 - (i.height * s) / 2 + Math.cos(t * 0.4) * 7 * U, i.width * s, i.height * s); return; }
  const gr = g.createLinearGradient(0, 0, 0, H); (T.background || [C.ink, C.panel]).forEach((c, i, a) => gr.addColorStop(i / Math.max(1, a.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (T.pattern === 'none') return;
  const q = 72 * U, off = (t * 10 * U) % q; g.save(); g.globalAlpha = 0.1; g.fillStyle = g.strokeStyle = C.pattern || '#fff'; g.lineWidth = 2 * U;
  if (T.pattern === 'grid') { g.beginPath(); for (let x = off - q; x < W; x += q) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = off - q; y < H; y += q) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); }
  else for (let y = off - q, n = 0; y < H + q; y += q, n++) for (let x = off - q + (n % 2) * q / 2; x < W + q; x += q) g.fillRect(x, y, 13 * U, 13 * U);
  g.restore();
}

/* ---------- 角色 ---------- */
const put = (key, b, dx = 0, dy = 0) => g.drawImage(imgs[key], b[0] + dx, b[1] + dy, b[2] - b[0], b[3] - b[1]);
const about = (x, y, fn) => { g.translate(x, y); fn(); g.translate(-x, -y); };
function character(t, { face, pop = 1, lift = 0, prev, since = 9 }) {
  const ps = MOD?.pose(face, prev, since), talk = MOD ? mouthAt(t) : 0;
  const [nx, ny] = RIG.neck, br = Math.sin(t * 1.7), px = Math.sin(t * 0.55) * 0.6, py = Math.cos(t * 0.4) * 0.4;
  const sy = 1 + br * 0.004, rise = (SH - ny) * (sy - 1);
  for (const l of RIG.layers) {
    const m = l.motion; if ((m === 'scenery' || m === 'frame') && !scenery()) continue;
    g.save();
    if (m === 'scenery') { about(SW / 2, SH / 2, () => g.scale(1.02, 1.02)); g.translate(-px * 14, -py * 10); }
    else if (m !== 'frame') g.translate(px * 8, py * 5);
    if (m === 'breathe') about(0, SH, () => g.scale(1, sy));
    if (m === 'sway') { g.translate(0, -rise * 0.6); about(...(l.pivot || RIG.neck), () => g.rotate(Math.sin(t * 1.1) * 0.012)); }
    if (m === 'bob') g.translate(0, Math.sin(t * 1.7 + 0.9) * 9 - rise * 0.7 - lift);
    if (m === 'head') { g.translate(0, -rise + Math.sin(t * 1.7 + 0.4) * 5); about(nx, ny, () => { g.rotate(Math.sin(t * 0.8) * 0.014 + px * 0.02 + (ps?.tilt || 0)); g.scale(pop, pop); }); }
    // 只有一張圖的角色：整張做呼吸與換表情的彈跳
    if (m === 'whole') about(SW / 2, SH, () => { g.scale(pop, sy * pop); g.rotate(Math.sin(t * 0.8) * 0.006); });
    if (l.custom) MOD[l.custom](g, imgs, t, ps, talk);
    else if (l.faces) { const f = l.faces[face] ? face : Object.keys(l.faces)[0]; put(l.faces[f][0], l.faces[f][1]); } else put(l.src, l.box);
    g.restore();
  }
}
// cam: [x, y, zoom]，x、y 是角色圖上的座標；回傳把角色座標換成畫面座標的函式
function camera(cam, t, opt) {
  const z = cam[2], s = K * z, hw = W / 2 / s, hh = H / 2 / s;
  const cx = SIDE ? cam[0] : clamp(cam[0], hw, SW - hw), cy = 2 * hh >= SH ? SH - hh : clamp(cam[1], hh, SH - hh);
  g.save(); g.translate(CX, H / 2); g.scale(s, s); g.translate(-cx, -cy); character(t, opt); g.restore();
  return (x, y) => [CX + (x - cx) * s, H / 2 + (y - cy) * s];
}

/* ---------- 介面元件（座標都是畫面像素） ---------- */
const ui = {
  g, W, H, U, C, SANS, PIX, SIDE, T, rng, clamp, ease, easeOut, back, mix, imgs,
  box(x, y, w, h, o = 10 * U, fill = C.panel) { g.fillStyle = C.accent; g.fillRect(x + o, y + o, w, h); g.fillStyle = C.accent2; g.fillRect(x - o * 0.6, y - o * 0.6, w, h); g.fillStyle = fill; g.fillRect(x, y, w, h); g.strokeStyle = C.ink; g.lineWidth = 7 * U; g.strokeRect(x, y, w, h); },
  // 字太長時自動縮小到 max 寬度內
  text(s, x, y, size, { color = C.ink, align = 'left', weight = 700, font = SANS, spacing = 0, max = Infinity } = {}) {
    const set = (z) => { g.font = `${weight} ${z}px ${font}`; g.letterSpacing = spacing + 'px'; }; set(size);
    const w = g.measureText(s).width; if (w > max) { size *= max / w; set(size); }
    g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(s, x + (align === 'center' ? spacing / 2 : 0), y); g.letterSpacing = '0px'; return Math.min(w, max);
  },
  pop(x, y, s, fn) { if (s <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); g.translate(-x, -y); fn(); g.restore(); },
  // 重點標籤：k 是出現後經過的秒數
  label(k, s, y = H * 0.59, x = SIDE ? W * 0.27 : W / 2) { if (k < 0) return; g.font = `700 ${54 * U}px ${SANS}`; const w = Math.min(g.measureText(s).width + 88 * U, (SIDE ? W * 0.5 : W) - 80 * U), h = 94 * U; ui.pop(x, y + h / 2, back(k / 0.25), () => { g.fillStyle = C.accent; g.fillRect(x - w / 2 + 9 * U, y + 9 * U, w, h); g.fillStyle = C.ink; g.fillRect(x - w / 2, y, w, h); ui.text(s, x, y + 66 * U, 54 * U, { color: C.soft, align: 'center', max: w - 50 * U }); }); },
  // 清單一項一項跳出來，預設在對話框上方；直式配 view "list"、dialogY 0.72、最多 3 項才不擋臉；gap 是間隔秒數
  list(k, items, y = (SIDE ? H * 0.62 : H * 0.685) - items.length * 116 * U, gap = 0.5, x = SIDE ? W * 0.27 : W / 2) { const w = (SIDE ? W * 0.44 : W * 0.72), h = 92 * U; items.forEach((s, i) => { const kk = k - i * gap; if (kk < 0) return; const yy = y + i * 116 * U; ui.pop(x, yy + h / 2, back(kk / 0.28), () => { ui.box(x - w / 2, yy, w, h, 8 * U); ui.text(s, x, yy + 65 * U, 52 * U, { align: 'center', max: w - 60 * U }); }); }); },
  // 像素圖：rows 是字串陣列，'.' 透明，'1' 用第一色，依此類推
  sprite(rows, x, y, s, colors) { rows.forEach((r, j) => [...r].forEach((v, i) => { if (v === '.') return; g.fillStyle = colors[+v - 1]; g.fillRect(x + i * s, y + j * s, s + 0.6, s + 0.6); })); },
  tap(k, x, y) { if (k < -0.25 || k > 0.55) return; const d = k < 0 ? easeOut((k + 0.25) / 0.25) : 1; g.save(); g.translate(x, y); if (k >= 0) { const r = (50 + easeOut(k / 0.55) * 130) * U; g.globalAlpha = 1 - easeOut(k / 0.55); g.lineWidth = 12 * U; for (const [o, c] of [[-6, C.accent2], [6, C.accent], [0, '#fff']]) { g.strokeStyle = c; g.strokeRect(-r + o, -r + o, 2 * r, 2 * r); } } g.globalAlpha = k < 0 ? d * 0.9 : clamp(1 - k / 0.3) * 0.9; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, mix(70, 40, d) * U, 0, 6.29); g.fill(); g.lineWidth = 8 * U; g.strokeStyle = C.ink; g.stroke(); g.restore(); },
  burst(k, x = CX, y = H * 0.45, n = 46) { if (k < 0 || k > 1.6) return; const r = rng(5); for (let i = 0; i < n; i++) { const a = r() * 6.28, v = (500 + r() * 900) * U * easeOut(k / 1.4), s = (10 + r() * 20) * U * clamp(1.5 - k); g.fillStyle = [C.accent, C.accent2, '#fff', C.soft][i % 4]; g.fillRect(x + Math.cos(a) * v - s / 2, y + Math.sin(a) * v + k * k * 160 * U - s / 2, s, s); } },
  confetti(k) { if (k < 0) return; const r = rng(31); for (let i = 0; i < 60; i++) { const x = r() * W, d = r() * 1.4, v = (560 + r() * 420) * U, s = (12 + r() * 18) * U, w = r() * 6; const y = -40 + (k - d) * v; if (k < d || y > H) continue; const ww = s * Math.abs(Math.cos(k * 5 + w)); g.fillStyle = [C.accent, C.accent2, '#fff', C.soft][i % 4]; g.fillRect(x + Math.sin(k * 3 + w) * 26 * U - ww / 2, y, Math.max(3, ww), s); } },
  // QR 碼：四周留 4 格白邊，否則手機掃不到
  qr(url, x, y, size) { const q = qr(url), m = Math.floor(size / (q.size + 8)), z = m * (q.size + 8), flat = !Array.isArray(q.modules[0]) && !q.modules[0]?.length; g.fillStyle = '#fff'; g.fillRect(x, y, z, z); g.fillStyle = '#000'; for (let j = 0; j < q.size; j++) for (let i = 0; i < q.size; i++) if (flat ? q.modules[j * q.size + i] : q.modules[j][i]) g.fillRect(x + (i + 4) * m, y + (j + 4) * m, m, m); return z; },
  // 圖片裝框；contain 顯示完整、不裁切
  photo(k, name, x, y, w, h, rot = 0) { if (k < 0) return; const i = imgs[name]; if (!i) throw Error('image not listed in project.json: ' + name); const s = Math.min(w / i.width, h / i.height), iw = i.width * s, ih = i.height * s; g.save(); g.translate(x, y); g.rotate(rot); g.scale(back(k / 0.35), back(k / 0.35)); ui.box(-iw / 2 - 12 * U, -ih / 2 - 12 * U, iw + 24 * U, ih + 24 * U); g.drawImage(i, -iw / 2, -ih / 2, iw, ih); g.restore(); },
};
// 片尾卡：標題、副標、網址與 QR，都可省略
ui.endcard = (k, { kicker, title, sub, url, urlText, sign }) => {
  if (k < 0) return; const w = (SIDE ? W * 0.48 : W * 0.85), x = (SIDE ? W * 0.27 : W / 2) - w / 2, q = url ? 300 * U : 0;
  const h = (90 + (kicker ? 60 : 0) + 130 + (sub ? 90 : 0) + (sign ? 90 : 0)) * U + (url ? q + 100 * U : 0), y = SIDE ? H / 2 - h / 2 : Math.max(H * 0.8 - h, H * 0.43), m = x + w / 2, mw = w - 90 * U;
  ui.pop(m, y + h / 2, back(k / 0.3), () => {
    ui.box(x, y, w, h, 14 * U); let c = y + 50 * U; const a = { align: 'center', max: mw };
    if (kicker) { c += 40 * U; for (const [d, col] of [[5, C.accent], [-5, C.accent2], [0, C.ink]]) ui.text(kicker, m + d * U, c, 44 * U, { ...a, color: col, weight: 400, font: PIX }); c += 20 * U; }
    c += 110 * U; ui.text(title, m, c, 104 * U, a); if (sub) { c += 86 * U; ui.text(sub, m, c, 54 * U, { ...a, color: C.muted }); }
    if (url) { c += 36 * U; const z = ui.qr(url, m - q / 2, c, q); c += z + 62 * U; ui.text(urlText || url.replace(/^https?:\/\//, ''), m, c, 44 * U, a); }
    if (sign) { c += 82 * U; ui.text(sign, m, c, 54 * U, a); }
  });
};
// 開場 logo：彈出、爆開、掃過一道光。name 是 project.json images 裡的名稱；那場設 character: false
let shine;
ui.logo = (k, name, veil = '#fff7fa') => {
  const i = imgs[name]; if (!i) throw Error('ui.logo: no image ' + name);
  g.save(); g.globalAlpha = 0.55 * clamp(k * 5); g.fillStyle = veil; g.fillRect(0, 0, W, H); g.restore(); ui.burst(k - 0.22, W / 2, H / 2);
  shine ??= Object.assign(document.createElement('canvas'), { width: i.width, height: i.height });
  const x = shine.getContext('2d'), p = i.height * (-0.26 + ease((k - 0.5) / 0.65) * 1.51), gr = x.createLinearGradient(0, p, i.width * 0.15, p + i.height * 0.135);
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, i.width, i.height); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-atop';
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, i.width, i.height);
  const e = back(k / 0.38), s = Math.min(W / i.width, H / i.height) * 0.84 * e * (1 + 0.012 * Math.sin(k * 5)); if (e < 0.01) return;
  g.save(); g.translate(W / 2, H / 2 + Math.sin(k * 3) * 6 * U); g.rotate(Math.exp(-k * 4.5) * Math.sin(k * 17) * 0.1); g.scale(s, s); g.shadowColor = 'rgba(60,10,50,.35)'; g.shadowBlur = 30 * U; g.shadowOffsetY = 16 * U; g.drawImage(shine, -i.width / 2, -i.height / 2); g.restore();
};
// 開場大字：rows = [[字, 字級, 顏色], ...]，一行一行彈出，白邊加深色外框。y 是第一行中心
ui.big = (k, rows, y = 250 * U) => rows.forEach(([s, size, col = C.accent], i) => {
  const kk = k - i * 0.22, yy = y + i * 128 * U, z = size * U; if (kk < 0) return;
  ui.pop(W / 2, yy, back(kk / 0.25), () => { g.save(); g.translate(W / 2, yy); g.rotate(-0.035); g.font = `700 ${z}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const m = W - 120 * U; g.lineWidth = 34 * U; g.strokeStyle = C.ink; g.strokeText(s, 0, 0, m); g.lineWidth = 20 * U; g.strokeStyle = '#fff'; g.strokeText(s, 0, 0, m); g.fillStyle = col; g.fillText(s, 0, 0, m); g.restore(); });
});
// 愛心從臉的兩側冒出，不會蓋到臉
ui.hearts = (k, n = 10) => { if (k < 0) return; const r = rng(9); for (let i = 0; i < n; i++) {
  const x = W * (i % 2 ? 0.03 + 0.15 * r() : 0.82 + 0.15 * r()), d = r() * 1.6, s = (0.5 + r() * 0.7) * U, kk = (k - d) / 1.8; if (kk < 0 || kk > 1) continue;
  g.save(); g.translate(x + Math.sin(kk * 7 + i) * 18 * U, H * 0.52 - kk * 420 * U); g.rotate(Math.sin(kk * 5 + i) * 0.25); g.scale(s, s); g.globalAlpha = clamp((1 - kk) * 3) * clamp(kk * 8);
  g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-75, -8, -44, -66, 0, -28); g.bezierCurveTo(44, -66, 75, -8, 0, 40); g.lineWidth = 10; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = C.accent; g.fill(); g.restore(); } };
// 貼紙：draw(g) 以 (0,0) 為中心畫在約 300×300 內，自動加白邊、陰影、晃動。id 在同一支影片裡不能重複
const stick = {};
ui.sticker = (k, id, draw, x, y, { rot = 0, size = 1, label } = {}) => {
  if (k < 0) return; const s = size * U;
  if (!stick[id]) { const mk = () => Object.assign(document.createElement('canvas'), { width: 420, height: 420 }), a = mk(), w = mk(), b = mk(), ag = a.getContext('2d'), wg = w.getContext('2d'), bg = b.getContext('2d');
    ag.translate(210, 210); ag.lineJoin = 'round'; draw(ag, ui); wg.drawImage(a, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, 420, 420);
    for (let i = 0; i < 28; i++) bg.drawImage(w, Math.cos((i / 28) * 6.283) * 15, Math.sin((i / 28) * 6.283) * 15); bg.drawImage(a, 0, 0); stick[id] = b; }
  const e = back(k / 0.3) * s, wob = Math.sin(k * 2.2) * 0.035 + Math.exp(-k * 5) * Math.sin(k * 26) * 0.22;
  g.save(); g.translate(x, y); g.rotate(rot + wob); g.scale(e, e); g.shadowColor = 'rgba(60,10,35,.35)'; g.shadowOffsetY = 12 * U; g.shadowBlur = 16 * U; g.drawImage(stick[id], -210, -210); g.restore();
  if (label && k > 0.15) { const t = y + 138 * s; ui.pop(x, t + 30 * U, back((k - 0.15) / 0.22), () => { g.font = `700 ${40 * U}px ${SANS}`; const w = g.measureText(label).width + 40 * U; g.fillStyle = C.ink; g.fillRect(x - w / 2, t, w, 60 * U); ui.text(label, x, t + 44 * U, 40 * U, { color: C.soft, align: 'center' }); }); }
};
// other：另一個人的話，深色框、名牌在右邊
function dialog(k, dur, lines, y, { speaker = P.speaker, other = false } = {}) {
  if (k < 0) return; const w = SIDE ? W * 0.5 : W * 0.815, x = SIDE ? W * 0.04 : W * 0.083, h = (64 + lines.length * 86) * U; y ??= SIDE ? H * 0.68 : H * 0.6875;
  ui.pop(x + w / 2, y + h / 2, 0.92 + 0.08 * back(k / 0.22), () => {
    g.globalAlpha = clamp(k / 0.1); ui.box(x, y, w, h, 10 * U, other ? C.ink : C.panel);
    g.font = `700 ${40 * U}px ${SANS}`; const tw = g.measureText(speaker).width + 66 * U, tx = other ? x + w - 36 * U - tw : x + 36 * U; g.fillStyle = other ? C.accent : C.ink; g.fillRect(tx, y - 46 * U, tw, 62 * U); ui.text(speaker, tx + tw / 2, y - 3 * U, 40 * U, { color: other ? '#fff' : C.soft, align: 'center' });
    let n = Math.ceil(clamp(k / (dur * 0.72)) * [...lines.join('')].length);
    // 用整行寬度決定字級，打字過程中字才不會忽大忽小
    g.font = `700 ${62 * U}px ${SANS}`; const size = 62 * U * Math.min(1, (w - 92 * U) / Math.max(...lines.map((l) => g.measureText(l).width)));
    lines.forEach((l, i) => { const cs = [...l], s = cs.slice(0, Math.max(0, n)).join(''); n -= cs.length; ui.text(s, x + 46 * U, y + (96 + i * 86) * U, size, { color: other ? C.panel : C.ink }); }); g.globalAlpha = 1;
  });
}

/* ---------- 轉場 ---------- */
function transition(t) {
  for (const s of TL.scenes.slice(1)) {
    const k = (t - s.start) / 0.2; if (k < -0.5 || k > 1) continue; const p = 1 - Math.abs(k < 0 ? k / 0.5 : k);
    if (T.transition === 'none') continue;
    if (T.transition === 'fade') { g.globalAlpha = p; g.fillStyle = C.ink; g.fillRect(0, 0, W, H); g.globalAlpha = 1; continue; }
    const r = rng(1000 + Math.round(t * FPS) * 37); tg.drawImage(cv, 0, 0);
    for (let i = 0; i < 13; i++) { const y = r() * H, h = (30 + r() * 130) * U, o = (r() - 0.5) * 260 * U * p; g.drawImage(tc, 0, y, W, h, o, y, W, h); if (r() < 0.45) { g.globalAlpha = 0.5 * p; g.fillStyle = r() < 0.5 ? C.accent : C.accent2; g.fillRect(o > 0 ? 0 : W - 90 * U, y, (90 + r() * 200) * U, h * 0.3); g.globalAlpha = 1; } }
  }
}
const view = (v) => (typeof v === 'string' ? RIG.views[v] || (v === 'end' && RIG.views.full) || (() => { throw Error('unknown view ' + v); })() : v);
const popAt = (k) => (RIG.steady || k < 0 || k > 0.38 ? 1 : 1 + Math.sin((k / 0.38) * Math.PI) * 0.07 * (1 - (k / 0.38) * 0.4));
let hooks = {};
function drawFrame(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
  const i = Math.max(0, TL.scenes.findLastIndex((s) => t >= s.start - 1e-6)), s = TL.scenes[i], def = P.scenes[i], k = t - s.start, len = s.end - s.start;
  const li = Math.max(0, s.lines.findLastIndex((l) => t >= l.start - 0.12)), line = s.lines[li], dl = def.lines[li] || {};
  const from = view(def.from || def.view || 'full'), to = view(def.to || def.view || 'full'), e = def.move ? easeOut(k / def.move) : ease(k / len);
  const cam = from.map((v, j) => mix(v, to[j], e)); if (!RIG.steady) cam[2] += k * 0.005;  def.lines.forEach((d, n) => { if (d.up) cam[1] += (d.up / cam[2]) * ease((t - s.lines[n].start) / 0.45); });  // up：這句開始時角色上移幾 px，避開片尾卡
                       // 永遠有一點點推近，畫面才不會死板
  const hop = def.hop != null && k > def.hop ? Math.abs(Math.sin((k - def.hop) * 6.5)) * 24 * clamp(1.4 - (k - def.hop)) : 0;
  const ctx = { k, t, len, line: li, at: (n) => t - s.lines[n].start }, h = hooks[s.id] || {};  // at(n)：第 n 句開始後經過幾秒
  backdrop(t); particles(t, false);
  h.behind?.(ui, ctx);
  if (def.character !== false) {
    // 表情事件：每句開頭換一次，句中可用 swap: [[秒, 表情]] 再換
    const ev = def.lines.flatMap((d, n) => [[n ? s.lines[n].start - 0.12 : s.start, d.face], ...(d.swap || []).map(([a, f]) => [s.lines[n].start + a, f])]).filter((e) => e[1]).sort((a, b) => a[0] - b[0]);
    const ei = Math.max(0, ev.findLastIndex((e) => t >= e[0])), now = ev[ei] || [s.start, 'smile'];
    ctx.map = camera(cam, t, { face: now[1], prev: ev[ei - 1]?.[1], since: t - now[0], pop: popAt(t - now[0]), lift: hop });
  }
  particles(t, true);
  if (def.logo) ui.logo(k, def.logo, def.veil);
  h.front?.(ui, ctx);
  if (line && dl.text) dialog(t - line.start, line.dur, dl.text, def.dialogY != null ? def.dialogY * H : undefined, dl);
  h.top?.(ui, ctx);
  transition(t);
}

/* ---------- 載入與輸出 ---------- */
const Q = new URLSearchParams(location.search), post = (n, b) => fetch(`/${Q.get('to') || 'frames'}/${n}`, { method: 'POST', body: b });
const log = (s) => fetch('/log/' + Q.get('w'), { method: 'POST', body: s });
try {
  hooks = (await import('/scenes.js')).default || {};
  for (const id of Object.keys(hooks)) if (!P.scenes.some((s) => s.id === id)) throw Error('scenes.js has unknown scene: ' + id);
  const load = (k, src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { imgs[k] = i; ok(); }; i.onerror = () => no(Error('image failed: ' + src)); i.src = src; });
  const need = new Set(); for (const l of RIG.layers) l.custom ? (l.parts || []).forEach((n) => need.add(n + '.webp')) : l.faces ? Object.values(l.faces).forEach((f) => need.add(f[0])) : need.add(l.src);
  await Promise.all([...[...need].map((n) => load(n, '/rig/' + n)), ...Object.entries(P.images || {}).map(([k, f]) => load(k, '/' + f)), ...(P.background ? [load('__bg', '/' + P.background)] : [])]);
  if (T.fontCss) await new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = T.fontCss; l.onload = ok; l.onerror = () => no(Error('font css failed')); document.head.append(l); });
  // 中文網路字型是切塊載入的，要先把會用到的字全部要到，不然前幾格會缺字
  const chars = [...new Set(JSON.stringify(P) + (await (await fetch('/scenes.js')).text()))].join('');
  for (const [f, ws] of [[T.font, [500, 700]], [T.pixelFont, [400]]]) for (const w of ws) if (T.fontCss && !(await document.fonts.load(`${w} 60px "${f}"`, chars)).length) throw Error('font missing: ' + f);
  g.imageSmoothingQuality = 'high';
  const total = Math.round(TL.dur * FPS), list = Q.has('n') ? Q.get('n').split(',').map(Number) : Array.from({ length: Math.min(+Q.get('b'), total) - +Q.get('a') }, (_, i) => +Q.get('a') + i);
  for (const n of list) { drawFrame(n / FPS); await post(`f${String(n).padStart(5, '0')}.jpg`, await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.95))); }
  await log('done ' + list.length);
} catch (e) { await log('ERR ' + (e.stack || e)); }
