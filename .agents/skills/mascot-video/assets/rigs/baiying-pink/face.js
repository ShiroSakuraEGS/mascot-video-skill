// 白櫻仔的臉：九種表情（眉、嘴、臉紅）照表情參考圖，眼睛照角色立繪。全部向量繪製。
// open 眼睛張開、iris 瞳孔大小、gx/gy 眼神；眉毛 ix/iy 內端、ox/oy 外端、bow 彎度（參考圖座標：x 離臉中線、y 由上往下，下巴 440）
const ARCH = { ix: 78, iy: 62, ox: 215, oy: 92, bow: -22 }, HIGH = { ix: 78, iy: 30, ox: 205, oy: 60, bow: -22 }, WORRY = { ix: 66, iy: 60, ox: 205, oy: 88, bow: 14, tick: 1 }, MAD = { ix: 42, iy: 140, ox: 202, oy: 70, bow: 5, tick: 0 };
const N = { open: 1, iris: 1, gx: 0, gy: 0, wink: 0, blush: 0, heat: 0, sweat: 0, tear: 0, anger: 0, tilt: 0, tick: 0, ...ARCH, mouth: 'normal' };
export const FACES = {
  normal: {}, smile: { mouth: 'smile' }, happy: { ...HIGH, mouth: 'happy' },
  angry: { ...MAD, open: 0.92, anger: 1, blush: 0.25, mouth: 'angry' }, sad: { ...WORRY, open: 0.93, tear: 1, mouth: 'sad' },
  shocked: { ...HIGH, open: 1.06, iris: 0.9, sweat: 1, mouth: 'shocked' }, blush: { ...WORRY, open: 0.95, heat: 1, mouth: 'blush' },
  smug: { ...WORRY, tick: 0.6, open: 0.7, tilt: -0.02, mouth: 'smug' }, wink: { ...HIGH, wink: 1, tilt: 0.035, mouth: 'happy' },
};
const lerp = (a, b, k) => a + (b - a) * k;
export function pose(face, prev, k) {           // 0.16 秒內從上一個表情滑到這個；嘴型直接換
  if (!FACES[face]) throw Error('unknown face ' + face);
  const b = { ...N, ...FACES[face] }, a = { ...N, ...FACES[prev || face] }, e = Math.min(1, k / 0.16), o = {};
  for (const n in b) o[n] = typeof b[n] === 'number' ? lerp(a[n], b[n], e) : b[n]; return o;
}
/* ---------- 嘴巴：座標是參考圖放大後、以臉中線與下巴為原點 ---------- */
const LIP = '#7d1f34';
const line = (g, w, ...d) => { g.lineWidth = w; g.strokeStyle = LIP; for (const c of d) { g.beginPath(); g.moveTo(c[0], c[1]); g.bezierCurveTo(...c.slice(2)); g.stroke(); } };
const MOUTH = {
  normal: (g) => line(g, 4, [-16, -91, -8, -96, 8, -96, 16, -91]),
  smile: (g) => line(g, 4, [-53, -112, -38, -100, -22, -95, -5, -94], [9, -94, 24, -96, 40, -102, 53, -112]),
  happy(g, k) {
    const b = -57 * k - 122 * (1 - k), o = new Path2D(`M-57 -122C-25 -128 25 -128 57 -122C55 -84 34 ${b} 0 ${b}C-34 ${b} -55 -84 -57 -122Z`);
    g.save(); g.clip(o); g.fillStyle = '#a2374c'; g.fillRect(-70, -140, 140, 100); g.fillStyle = '#f98480'; g.beginPath(); g.ellipse(0, -66, 52, 36, 0, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-52, -130); g.lineTo(52, -130); g.lineTo(48, -116); g.quadraticCurveTo(0, -109, -48, -116); g.fill(); g.restore();
    g.lineWidth = 4; g.strokeStyle = '#4d1424'; g.stroke(o);
  },
  angry: (g) => line(g, 4.5, [-49, -88, -38, -98, -22, -98, -9, -96], [8, -97, 22, -98, 38, -98, 50, -88]),
  sad(g) { line(g, 4.5, [-49, -97, -38, -107, -22, -107, -9, -104], [6, -104, 22, -107, 38, -107, 49, -97]); g.fillStyle = 'rgba(235,130,135,.55)'; g.beginPath(); g.ellipse(0, -91, 13, 3, 0, 0, 6.29); g.fill(); },
  shocked(g, k) {
    const h = 22 * (0.9 + 0.1 * k); const o = new Path2D(`M-33 -84C-34 ${-92 - h * 1.4} 34 ${-92 - h * 1.4} 34 -84C33 ${-80 + h} -32 ${-80 + h} -33 -84Z`);
    g.save(); g.clip(o); g.fillStyle = '#a2374c'; g.fillRect(-50, -130, 100, 70); g.fillStyle = '#f98480'; g.beginPath(); g.ellipse(1, -74, 32, 19, 0, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.fillRect(-40, -125, 80, 17); g.restore(); g.lineWidth = 4; g.strokeStyle = '#4d1424'; g.stroke(o);
  },
  blush(g) { g.beginPath(); g.moveTo(-64, -95); g.quadraticCurveTo(-50, -104, -36, -98); for (let i = 0; i < 4; i++) { g.quadraticCurveTo(-27 + i * 18, -91 - (i % 2) * 13, -18 + i * 18, -98); } g.quadraticCurveTo(52, -103, 66, -96); g.lineWidth = 4; g.strokeStyle = LIP; g.stroke(); },
  smug(g) { g.beginPath(); g.moveTo(-63, -114); g.bezierCurveTo(-20, -112, 40, -115, 83, -138); g.bezierCurveTo(70, -108, 30, -96, -8, -98); g.bezierCurveTo(-32, -99, -50, -106, -63, -114); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = LIP; g.stroke(); },
};
const drop = (g, x, y, s, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(12, -14, 26, 0, 26, 18); g.arc(0, 18, 26, 0, Math.PI); g.bezierCurveTo(-26, 0, -12, -14, 0, -46); g.fillStyle = 'rgba(232,247,255,.92)'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#6f5a72'; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-9, 16, 5, 9, 0.3, 0, 6.29); g.fill(); g.restore(); };
const spot = { l: [548, 862], r: [892, 862] };
/* ---------- 眼睛：照參考圖描的向量，座標是參考圖放大區的像素（畫布 = 380 + x/2, 700 + y/2），畫的是右眼，左眼鏡射 ---------- */
const LOW = 487, AXIS = 692;
const LID = [[866, 338], [915, 288], [985, 243], [1065, 212], [1150, 198], [1228, 208], [1283, 246], [1300, 300], [1288, 366], [1240, 452]];   // 睫毛下緣＝眼白上緣
const LASH = [[858, 330], [905, 268], [980, 214], [1062, 178], [1155, 160], [1248, 172], [1314, 218], [1332, 292], [1312, 374], [1240, 456]];  // 睫毛上緣
const UNDER = [[1205, 468], [1130, 488], [1030, 490], [940, 462], [884, 408]];
const IRIS = [[1045, 190], [1112, 206], [1160, 258], [1179, 322], [1164, 396], [1108, 470], [1052, 486], [972, 473], [928, 424], [912, 344], [928, 272], [978, 212]];
const spline = (g, pts, closed) => { const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]); for (let i = 0; i < (closed ? n : n - 1); i++) { const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, ...p2); } };
const heart = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h * 0.5); g.bezierCurveTo(x - w * 0.2, y + h * 0.3, x - w * 0.52, y + h * 0.04, x - w * 0.5, y - h * 0.2); g.bezierCurveTo(x - w * 0.47, y - h * 0.52, x - w * 0.12, y - h * 0.56, x, y - h * 0.24); g.bezierCurveTo(x + w * 0.12, y - h * 0.56, x + w * 0.47, y - h * 0.52, x + w * 0.5, y - h * 0.2); g.bezierCurveTo(x + w * 0.52, y + h * 0.04, x + w * 0.2, y + h * 0.3, x, y + h * 0.5); g.closePath(); };
function eye(g, side, op, p, dx) {
  const shut = op < 0.24, o = Math.max(0.2, Math.min(1.08, op)), low = LOW - (shut ? 14 : 0);
  const lid = LID.map(([x, y]) => [x, low - (LOW - y) * o]), top = LASH.map(([x, y], i) => [x, lid[i][1] - (LID[i][1] - y) * Math.max(0.62, o)]);
  g.save(); g.translate(380 + dx, 700); g.scale(0.5, 0.5); if (side === 'l') { g.translate(2 * AXIS, 0); g.scale(-1, 1); } g.lineJoin = g.lineCap = 'round';
  if (!shut) {
    const shape = () => { g.beginPath(); g.moveTo(...lid[0]); spline(g, lid); spline(g, [lid[9], ...UNDER.map(([x, y]) => [x, Math.max(y, LOW - (LOW - y) * o)]), lid[0]]); g.closePath(); };
    g.save(); shape(); g.clip(); g.fillStyle = '#fdf9f7'; g.fillRect(840, 120, 520, 400);
    // 上眼皮落在眼白上的灰影
    const sh = (LOW - 285) * o; g.fillStyle = '#c2b7b7'; g.beginPath(); g.moveTo(840, LOW - sh - 40); g.quadraticCurveTo(1080, LOW - sh - 34, 1340, LOW - sh + 22); g.lineTo(1340, 60); g.lineTo(840, 60); g.fill();
    const gx = (side === 'l' ? -1 : 1) * p.gx * 1.7, gy = p.gy * 1.4 + (1 - Math.min(1, o)) * 26;
    g.translate(1045 + gx, 345 + gy); g.scale(p.iris, p.iris); g.translate(-1045, -345);
    const ir = () => { g.beginPath(); g.moveTo(...IRIS[0]); spline(g, IRIS, true); g.closePath(); };
    ir(); g.save(); g.clip();
    const f = g.createLinearGradient(0, 290, 0, 487); f.addColorStop(0, '#ee4f86'); f.addColorStop(1, '#ff62a8'); g.fillStyle = f; g.fillRect(890, 170, 310, 340);
    g.fillStyle = 'rgba(214,58,112,.28)'; g.beginPath(); g.moveTo(1045, 350); g.lineTo(1200, 395); g.lineTo(1200, 250); g.lineTo(890, 250); g.lineTo(890, 415); g.fill();
    // 上半的深色遮影，跟著眼皮下來
    g.fillStyle = '#9d4662'; g.beginPath(); g.moveTo(880, 326); g.quadraticCurveTo(1040, 268, 1210, 284); g.lineTo(1210, 150); g.lineTo(880, 150); g.fill(); g.restore();
    ir(); g.lineWidth = 9; g.strokeStyle = '#6d1c40'; g.stroke();
    heart(g, 1037, 336, 104, 96); g.lineWidth = 24; g.strokeStyle = '#c23a8c'; g.stroke(); const hf = g.createLinearGradient(0, 290, 0, 386); hf.addColorStop(0, '#f6dcfb'); hf.addColorStop(0.45, '#ffffff'); hf.addColorStop(1, '#fbeaff'); g.fillStyle = hf; g.fill();
    g.restore();
  }
  // 睫毛：深咖啡粗帶，外緣一條近黑線
  g.beginPath(); g.moveTo(...lid[0]); spline(g, lid); const back = [...top].reverse(); g.lineTo(...back[0]); spline(g, back); g.closePath(); g.fillStyle = '#5a2a31'; g.fill();
  g.beginPath(); g.moveTo(...top[0]); spline(g, top); g.lineWidth = 9; g.strokeStyle = '#1d090c'; g.stroke();
  g.beginPath(); g.moveTo(...lid[0]); spline(g, lid); g.lineWidth = 5; g.strokeStyle = '#2b1014'; g.stroke();
  if (!shut) { const d = (1 - Math.min(1, o)) * 60, c = [[884, 222 + d], [950, 158 + d], [1040, 116 + d], [1135, 108 + d]]; g.beginPath(); g.moveTo(...c[0]); spline(g, c); g.lineWidth = 6; g.strokeStyle = '#7b2838'; g.stroke(); }
  g.restore();
}
// 瀏海落在臉上的影子
const hot = {}; const heat = (im, k) => { const q = Math.round(k * 5); if (hot[q]) return hot[q]; const c = document.createElement('canvas'); c.width = 1472; c.height = 1400; const x = c.getContext('2d'); x.globalAlpha = q / 5; const gr = x.createRadialGradient(0, 0, 20, 0, 0, 330); gr.addColorStop(0, 'rgba(255,96,118,.72)'); gr.addColorStop(0.55, 'rgba(255,104,124,.5)'); gr.addColorStop(1, 'rgba(255,110,130,0)'); x.save(); x.translate(720, 960); x.scale(1.25, 0.6); x.fillStyle = gr; x.fillRect(-340, -340, 680, 680); x.restore();
  x.strokeStyle = 'rgba(205,62,88,.62)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); for (let i = -13; i <= 13; i++) { const X = 720 + i * 25, h = 78 - Math.abs(i) * 2.2; x.moveTo(X + h * 0.45, 975 - h); x.lineTo(X - h * 0.45, 975 + h); } x.stroke(); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(im['face.webp'], 0, 0); return (hot[q] = c); };
let shade; const bangs = (im) => { if (shade) return shade; const c = document.createElement('canvas'); c.width = 1472; c.height = 1400; const x = c.getContext('2d'); x.drawImage(im['hairF.webp'], -8, 26); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#c99ba2'; x.fillRect(0, 0, 1472, 1400); x.globalCompositeOperation = 'destination-in'; x.drawImage(im['face.webp'], 0, 0); return (shade = c); };
export function features(g, im, t, p, talk) {
  const part = (n, x, y, w, h) => g.drawImage(im[n + '.webp'], x, y, w, h);
  // 眨眼：約每 3 秒一次
  const c = (t + 0.9) % 3.1, bl = c < 0.16 ? Math.sin((c / 0.16) * Math.PI) : 0, dx = Math.sin(t * 0.55) * 5;
  const cheek = (al) => { for (const m of [-1, 1]) { g.save(); g.globalAlpha = al; g.translate(720 + m * 178 + dx, 985); g.scale(1.6, 0.8); const gr = g.createRadialGradient(0, 0, 5, 0, 0, 92); gr.addColorStop(0, 'rgba(255,92,120,.85)'); gr.addColorStop(1, 'rgba(255,92,120,0)'); g.fillStyle = gr; g.fillRect(-95, -95, 190, 190); g.restore(); } };
  if (p.blush > 0.02) cheek(p.blush);
  if (p.heat > 0.02) g.drawImage(heat(im, p.heat), 0, 0);   // 整張臉紅起來，斜線橫過鼻子
  g.save(); g.globalAlpha *= 0.8; g.drawImage(bangs(im), 0, 0); g.restore();
  for (const side of ['l', 'r']) eye(g, side, Math.max(0, p.open * (1 - bl)) * (side === 'l' ? 1 - p.wink : 1), p, dx);
  g.save(); g.translate(720 + dx, 1220); g.scale(1.353, 1.353); g.lineCap = g.lineJoin = 'round'; MOUTH[p.mouth](g, 0.9 + 0.1 * talk); g.restore();
  if (p.tear > 0.05) for (const m of [-1, 1]) { g.save(); g.globalAlpha = p.tear; drop(g, 720 + dx + m * 232, 948, 0.62, -m * 1.15); g.restore(); }
  if (p.sweat > 0.05) { g.save(); g.globalAlpha = p.sweat; drop(g, 958 + dx, 1012 + Math.sin(t * 2.2) * 5, 0.72); g.restore(); }
}
export function over(g, im, t, p) {               // 頭髮前面：半透明眉毛與漫畫符號
  const dx = Math.sin(t * 0.55) * 5;
  for (const m of [-1, 1]) {
    g.save(); g.globalAlpha *= 0.78; g.translate(720 + dx, 1220); g.scale(m * 1.353, 1.353); g.translate(0, -440); g.lineCap = g.lineJoin = 'round';
    const cx = (p.ix + p.ox) / 2, cy = (p.iy + p.oy) / 2 + p.bow; g.beginPath(); g.moveTo(p.ix, p.iy - 4); g.quadraticCurveTo(cx, cy - 3, p.ox, p.oy); g.quadraticCurveTo(cx, cy + 7, p.ix, p.iy + 5); g.closePath(); g.fillStyle = '#b8566f'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = '#6b1c30'; g.stroke();
    if (p.tick > 0.05) { g.globalAlpha *= p.tick; g.beginPath(); g.moveTo(p.ix - 9, p.iy + 8); g.quadraticCurveTo(p.ix - 22, p.iy - 2, p.ix - 23, p.iy - 16); g.stroke(); } g.restore();
  }
  if (p.anger > 0.05) { g.save(); g.translate(1090, 330); g.scale(p.anger * (1 + 0.06 * Math.sin(t * 12)), p.anger); g.lineCap = 'round'; for (const [c, w] of [['#fff', 30], ['#e01e4f', 14]]) for (let i = 0; i < 4; i++) { g.strokeStyle = c; g.lineWidth = w; g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(14, 50); g.quadraticCurveTo(16, 16, 50, 14); g.stroke(); } g.restore(); }
}
