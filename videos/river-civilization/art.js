// 手繪風插畫：全部用 canvas 畫，位置只由時間決定。座標以 1080×1920 為準。
import { LAND, TAIWAN } from './geo.js';
import { RIVERS } from './rivers.js';
const INK = '#0B3B52', TAU = 6.2832, sin = Math.sin, cos = Math.cos;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), es = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, eo = (x) => 1 - Math.pow(1 - cl(x), 3), mix = (a, b, k) => a + (b - a) * k;
const bk = (x) => { x = cl(x); return 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); };
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, k) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], k))).join()})`; };
/* ---------- 小工具 ---------- */
const P = (g, d, fill, lw = 5, st = INK) => { const p = typeof d === 'string' ? new Path2D(d) : d; if (fill) { g.fillStyle = fill; g.fill(p); } if (lw) { g.lineWidth = lw; g.strokeStyle = st; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } };
const poly = (pts, close = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (close) p.closePath(); return p; };
const smooth = (pts) => { const p = new Path2D(); p.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); p.lineTo(...pts[pts.length - 1]); return p; };
const circ = (x, y, r, ry = r) => { const p = new Path2D(); p.ellipse(x, y, r, ry, 0, 0, TAU); return p; };
const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const grad = (g, y0, y1, ...cs) => { const r = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => r.addColorStop(i / (cs.length - 1), c)); return r; };
const at = (g, x, y, s, fn, rot = 0) => { if (s <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); fn(g); g.restore(); };
const limb = (g, pts, w, c, lw = 5) => { const p = smooth(pts); g.lineCap = g.lineJoin = 'round'; g.lineWidth = w + lw * 2; g.strokeStyle = INK; g.stroke(p); g.lineWidth = w; g.strokeStyle = c; g.stroke(p); };
function pill(ui, k, s, x, y, size = 46, fill = INK, col = '#FFF8EC') { if (k < 0) return; const { g } = ui; g.font = `700 ${size}px ${ui.SANS}`; const w = g.measureText(s).width + size * 1.1, h = size * 1.55; at(g, x, y, bk(k / 0.28), () => { P(g, rr(-w / 2, -h / 2, w, h, h / 2), fill, 6, '#FFF8EC'); ui.text(s, 0, size * 0.36, size, { color: col, align: 'center' }); }); }
const cloud = (g, x, y, s, a = 0.9) => at(g, x, y, s, () => { g.globalAlpha *= a; g.fillStyle = '#fff'; g.fill(new Path2D('M-150 30C-190 30 -190 -20 -140 -22C-130 -70 -60 -80 -40 -45C-10 -90 70 -80 75 -30C130 -45 160 30 110 30Z')); });
// 水面反光：橫向短線，越近越長
function shimmer(g, x0, x1, y0, y1, t, n, seed = 7, c = '#fff', a = 0.6) { const r = rng(seed); g.save(); g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const v = r(), y = mix(y0, y1, v * v), x = mix(x0, x1, r()), p = r() * TAU, w = mix(16, 100, v) * (0.6 + r()), m = 0.5 + 0.5 * sin(t * 1.8 + p); g.globalAlpha = a * m; g.lineWidth = mix(2.5, 6, v); const xx = x + sin(t * 0.7 + p) * 14; g.beginPath(); g.moveTo(xx - w / 2, y); g.quadraticCurveTo(xx, y - 3 - v * 5, xx + w / 2, y); g.stroke(); } g.restore(); }
const spark = (g, x, y, r, a) => { g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); for (let j = 0; j < 8; j++) { const q = r * (j % 2 ? 0.22 : 1), b = (j / 8) * TAU; g.lineTo(x + cos(b) * q, y + sin(b) * q); } g.fill(); g.restore(); };
const grass = (g, x, y, s, t, c, seed) => { const r = rng(seed); at(g, x, y, s, () => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.2 + sin(t * 1.3 + x + i) * 0.05, h = 60 + r() * 60; P(g, `M${i * 8 - 28} 0Q${i * 8 - 28 + sin(a) * h * 0.4} ${-h * 0.6} ${i * 8 - 24 + sin(a) * h} ${-h}Q${i * 8 - 18 + sin(a) * h * 0.4} ${-h * 0.5} ${i * 8 - 17} 0Z`, c, 3); } }); };
const tree = (g, x, y, s, c1, c2) => at(g, x, y, s, () => { P(g, 'M-10 0L-7 -90L7 -90L12 0Z', '#7a5a43', 4); P(g, 'M-70 -80C-100 -120 -70 -160 -45 -160C-40 -210 40 -215 48 -165C85 -165 100 -110 65 -82C40 -62 -40 -60 -70 -80Z', c1, 5); g.fillStyle = c2; g.fill(new Path2D('M-60 -90C-30 -70 40 -70 66 -92C80 -110 70 -120 60 -112C30 -92 -30 -92 -60 -110Z')); });
/* ---------- 人物：簡化的小人，腳底在 (0,0)，身高約 300 ---------- */
// arms / legs：[[肘x,肘y],[手x,手y]]，以肩、髖為起點
function person(g, x, y, s, o) {
  const { skin = '#e2b08a', top = '#fff', bottom = '#fff', hair = '#2b2a33', flip = 1, armB, armF, legB = [[-14, 62], [-18, 128]], legF = [[12, 62], [16, 128]], lean = 0, headTilt = 0, robe, hat, pants, item, itemB, bun, long } = o;
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  const hip = [0, -132], sh = [lean * 90, -222], add = (a, b) => [a[0] + b[0], a[1] + b[1]], L = (o0, seg, w, c) => limb(g, [o0, add(o0, seg[0]), add(o0, seg[1])], w, c);
  if (armB) L(sh, armB, 20, robe ? top : skin); itemB?.(g, armB && add(sh, armB[1]));
  for (const l of [legB, legF]) { L(hip, l, 24, pants || skin); const f = add(hip, l[1]); P(g, `M${f[0] - 12} ${f[1] - 6}h30q8 12 -4 12h-28z`, pants ? '#5b4636' : skin, 4); }
  P(g, `M${sh[0] - 34} ${sh[1] - 6}Q${sh[0]} ${sh[1] - 22} ${sh[0] + 34} ${sh[1] - 6}L38 -120L-38 -120Z`, top);
  if (bottom) P(g, robe ? 'M-38 -128L38 -128L50 -34L-48 -34Z' : 'M-37 -138L37 -138L46 -72L-46 -72Z', bottom);
  const hd = [sh[0] + lean * 34 + 4, sh[1] - 52];
  g.save(); g.translate(...hd); g.rotate(headTilt); P(g, 'M-10 26L-8 52L12 52L14 26Z', skin, 4);
  if (long) P(g, 'M-40 -10C-60 40 -50 70 -34 78C-10 80 -20 20 0 0Z', hair, 5);
  if (bun) P(g, circ(-34, -30, 18), hair, 5);
  P(g, 'M-34 -8C-34 -46 34 -50 37 -8C39 8 30 34 8 36C-18 38 -34 20 -34 -8Z', skin); P(g, 'M-38 4C-50 -58 34 -72 40 -16C22 -14 2 -20 -8 -32C-10 -14 -20 0 -24 14C-30 16 -36 12 -38 4Z', hair);
  g.fillStyle = INK; g.fill(circ(20, -2, 3.6, 5.6)); g.strokeStyle = '#a5523f'; g.lineWidth = 3; g.stroke(new Path2D('M16 17Q22 21 28 16')); g.fillStyle = 'rgba(236,120,100,.35)'; g.fill(circ(9, 10, 8, 5)); hat?.(g); g.restore();
  if (armF) L(sh, armF, 20, robe ? top : skin); if (armF && robe) P(g, circ(...add(sh, armF[1]), 11), skin, 4); item?.(g, armF && add(sh, armF[1])); g.restore();
}
const coneHat = (g) => { P(g, 'M-66 -14Q0 -28 70 -14L8 -74Q2 -78 -4 -74Z', '#e6c98a', 5); g.lineWidth = 2; g.strokeStyle = '#a98548'; g.stroke(new Path2D('M2 -72L-34 -20M2 -72L4 -24M2 -72L40 -20')); };

/* ========== 1. 文明地圖 ========== */
const merc = (la) => (Math.log(Math.tan(Math.PI / 4 + (la * Math.PI) / 360)) * 180) / Math.PI;
const land = new Path2D(); for (const r of LAND) { r.forEach(([x, y], i) => (i ? land.lineTo(x, -merc(y)) : land.moveTo(x, -merc(y)))); land.closePath(); }
// 四張局部圖：box=畫面位置，c=中心[經度, 緯度]，s=每度幾 px。河道是真實座標（rivers.js），方向一律上游 → 出海口
const PANELS = [
  { n: '尼羅河', box: [40, 120, 364, 884], c: [31.1, 19.2], s: 25.2, rivers: [['blue', 0.6], ['nile', 1]], col: '#1597C9', title: [27.9, 13.6], labels: [['地中海', 28.6, 33.5, 1], ['紅海', 36.7, 22.6, 1], ['埃及', 28.2, 26.4]] },
  { n: '兩河流域', box: [424, 120, 616, 282], c: [44.6, 33], s: 21, rivers: [['tigris', 1], ['euphrates', 1], ['shatt', 1]], col: '#17BEBB', title: [36, 29.1], labels: [['底格里斯河', 49.3, 34.5], ['幼發拉底河', 39.4, 32.1], ['波斯灣', 51.4, 28.5, 1]] },
  { n: '印度河', box: [424, 421, 616, 282], c: [74, 29.4], s: 17.4, rivers: [['indus', 1]], col: '#1597C9', title: [62.8, 34.2], peaks: [[78.5, 30.6], [81, 29.6], [83.6, 28.7], [86.2, 28], [88.8, 27.8]], labels: [['喜馬拉雅山', 84.6, 31.4], ['阿拉伯海', 62.6, 23.6, 1], ['印度', 78.4, 24.4]] },
  { n: '黃河', box: [424, 722, 616, 282], c: [108.2, 37.2], s: 21.6, rivers: [['huang', 1]], col: '#E0A526', title: [99.6, 40.3], labels: [['黃土', 108.7, 38], ['高原', 108.7, 36.6], ['渤海', 120.1, 39, 1]] },
];
const mid = (q, p) => { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const T = L[L.length - 1], d = cl(p) * T; let i = 1; while (i < q.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), a = q[Math.max(0, i - 2)], b = q[Math.min(q.length - 1, i + 2)]; return { x: mix(q[i - 1][0], q[i][0], f), y: mix(q[i - 1][1], q[i][1], f), a: Math.atan2(b[1] - a[1], b[0] - a[0]), T }; };
function panelMap(ui, v, q, t, green) {
  const { g } = ui, [bx, by, w, h] = v.box, s = v.s, X = (lo) => w / 2 + (lo - v.c[0]) * s, Y = (la) => h / 2 + (merc(v.c[1]) - merc(la)) * s;
  at(g, bx + w / 2, by + h / 2, bk(q / 0.35), () => { g.translate(-w / 2, -h / 2); const fr = rr(0, 0, w, h, 30); g.save(); g.shadowColor = 'rgba(11,59,82,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 10; P(g, fr, '#bfe3ea', 0); g.restore(); g.save(); g.clip(fr);
    g.save(); g.translate(X(0), Y(0)); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 14 / s; g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(land); g.fillStyle = '#f7ebcf'; g.fill(land); g.lineWidth = 3.5 / s; g.strokeStyle = '#8a6b45'; g.stroke(land); g.restore();
    for (const [a, b] of v.peaks || []) at(g, X(a), Y(b), 0.5, () => { P(g, 'M-46 26L0 -40L46 26Z', '#a9b7a8', 6, '#5f7468'); P(g, 'M-14 -20L0 -40L14 -20L4 -12L-4 -20Z', '#fff', 0); });
    const p = es((q - 0.2) / 0.9); let main;
    for (const [id, wd] of v.rivers) RIVERS[id].forEach((l, j) => { const pts = l.map(([a, b]) => [X(a), Y(b)]), d = poly(pts, false), T = mid(pts, 1).T, late = j || id === 'shatt' ? cl((p - 0.75) * 4) : p; if (late <= 0) return; g.save(); g.lineCap = g.lineJoin = 'round'; g.setLineDash([T * late, T * 2 + 50]);
      if (green > 0) { g.strokeStyle = `rgba(110,176,74,${0.5 * green})`; g.lineWidth = 34 * wd; g.stroke(d); } g.strokeStyle = '#fff'; g.lineWidth = 15 * wd; g.stroke(d); g.strokeStyle = v.col; g.lineWidth = 8.5 * wd; g.stroke(d); g.restore();
      if (wd === 1 && !j && id !== 'shatt') (main ||= []).push([pts, T]); });
    // 箭頭沿著河往下游走，看得出流向
    if (p >= 1) for (const [pts, T] of main) { const n = Math.max(2, Math.round(T / 190)); for (let i = 0; i < n; i++) { const f = (t * 42 / T + i / n) % 1, m = mid(pts, f), al = cl(f * 8) * cl((1 - f) * 8); g.save(); g.globalAlpha *= al; g.translate(m.x, m.y); g.rotate(m.a); P(g, 'M-11 -13L15 0L-11 13L-4 0Z', '#0B3B52', 4, '#fff'); g.restore(); } }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [n, a, b, sea] of v.labels) { g.font = `700 34px ${ui.SANS}`; g.lineWidth = 8; g.strokeStyle = sea ? '#e3f4f6' : '#fdf6e3'; g.strokeText(n, X(a), Y(b)); g.fillStyle = sea ? '#1f6f8f' : '#6b4f2e'; g.fillText(n, X(a), Y(b)); }
    g.restore(); P(g, fr, null, 7); pill(ui, q - 0.15, v.n, X(v.title[0]), Y(v.title[1]), 44, v.col === '#E0A526' ? '#8a5a06' : '#0B4F6C'); });
}
const wave3 = (g, c) => { for (let i = 0; i < 3; i++) { g.lineWidth = 15; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(new Path2D(`M-62 ${-34 + i * 34}q16 -22 31 0t31 0t31 0t31 0`)); } };
const wheat = (g) => { for (const [x, r, s] of [[-26, -0.22, 0.86], [26, 0.22, 0.86], [0, 0, 1]]) at(g, x, 62, s, () => { g.lineWidth = 7; g.strokeStyle = '#7c9a3b'; g.stroke(new Path2D('M0 0L0 -70')); for (let i = 0; i < 5; i++) for (const d of [-1, 1]) P(g, `M0 ${-60 - i * 15}q${d * 20} -2 ${d * 16} -24q${d * -16} 4 ${d * -16} 24z`, '#f0bf45', 3.5); P(g, 'M0 -134q-9 -14 0 -28q9 14 0 28z', '#f0bf45', 3.5); }, r); };
const hut = (g) => { P(g, 'M-48 58V-8H48V58Z', '#f3dcb2'); P(g, 'M-68 -4L0 -66L68 -4Z', '#d98a4e'); P(g, 'M-14 58V18Q0 4 14 18V58Z', '#7a4a30'); };
const city = (g) => { P(g, 'M-72 62V6H-30V62Z', '#e9c793'); P(g, 'M30 62V-4H72V62Z', '#e9c793'); P(g, 'M-40 62V-26H40V62Z', '#f6e2bd'); P(g, 'M-24 -26V-62H24V-26Z', '#f3cf97'); P(g, 'M-24 -62v-14h12v14h6v-14h12v14h6v-14h12v14z', '#f3cf97', 4); P(g, 'M-15 62V26Q0 8 15 26V62Z', '#7a4a30'); for (const x of [-56, 48]) P(g, `M${x} 22h12v14h-12z`, '#7a4a30', 3); };
export function map(ui, { k, t, at: A, dur }) {
  const { g, W, H } = ui; g.fillStyle = '#cfe6e2'; g.fillRect(0, 0, W, H);
  const z = eo(k / 2.6), s = mix(26, 10.5, z) * (1 + 0.012 * k * z * 0.4), cx = mix(33, 73.5, z), cy = mix(27, 24, z), X = (lo) => W / 2 + (lo - cx) * s, Y = (la) => 690 + (merc(cy) - merc(la)) * s;
  // 海面經緯線
  g.strokeStyle = 'rgba(11,79,108,.13)'; g.lineWidth = 2; for (let lo = -20; lo <= 160; lo += 10) { g.beginPath(); g.moveTo(X(lo), 0); g.lineTo(X(lo), H); g.stroke(); } for (let la = -60; la <= 70; la += 10) { g.beginPath(); g.moveTo(0, Y(la)); g.lineTo(W, Y(la)); g.stroke(); }
  g.save(); g.translate(W / 2 - cx * s, 690 + merc(cy) * s); g.scale(s, s);
  g.lineJoin = 'round'; g.lineWidth = 26 / s; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke(land); g.lineWidth = 12 / s; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(land);
  g.fillStyle = '#f4e6c8'; g.fill(land); g.lineWidth = 3.5 / s; g.strokeStyle = '#8a6b45'; g.stroke(land); g.restore();
  // 紙的質感：固定斑點
  const r = rng(11); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(138,107,69,${0.03 + r() * 0.05})`; g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * 7, 0, TAU); g.fill(); }
  // 全景：四條河的真實位置
  g.save(); g.globalAlpha = es((k - 1.2) / 0.8); g.lineCap = g.lineJoin = 'round'; for (const v of PANELS) for (const [id] of v.rivers) for (const l of RIVERS[id]) { const d = poly(l.map(([a, b]) => [X(a), Y(b)]), false); g.strokeStyle = '#fff'; g.lineWidth = 13; g.stroke(d); g.strokeStyle = v.col; g.lineWidth = 7; g.stroke(d); } g.restore();
  // 唸到哪條河，就放大哪一塊
  const D = dur(1), on = [0.02, 0.24, 0.56, 0.78].map((f) => A(1) - f * D); if (A(1) > -0.1) { g.fillStyle = `rgba(11,59,82,${0.18 * es((A(1) + 0.1) / 0.4)})`; g.fillRect(0, 0, W, H); }
  PANELS.forEach((v, i) => { if (on[i] > 0) panelMap(ui, v, on[i], t, es(A(2) / 0.8)); });
  // 水 → 種田 → 定居 → 城市
  const st = [[A(2) + 0.05, '有水', (h) => wave3(h, '#1597C9')], [A(2) - dur(2) * 0.55, '種田', wheat], [A(3) - dur(3) * 0.35, '定居', hut], [A(3) - dur(3) * 0.72, '城市', city]];
  st.forEach(([q, n, d], i) => { if (q < 0) return; const x = 118 + i * 190, y = 1108; if (i) { g.save(); g.globalAlpha = cl(q * 4); g.strokeStyle = '#FFF8EC'; g.lineWidth = 9; g.lineCap = 'round'; g.stroke(new Path2D(`M${x - 101} ${y - 13}l12 13l-12 13`)); g.restore(); }
    at(g, x, y + sin(t * 2 + i) * 3, bk(q / 0.32), () => { P(g, circ(0, 0, 72), '#FFF8EC', 6); at(g, 0, -6, 0.62, d); }); if (q > 0.12) pill(ui, q - 0.12, n, x, y + 78, 36); });
  if (A(1) < 0) ui.big(k - 0.5, [['文明，從河邊開始', 92, '#0B4F6C']], 330);
}

/* ========== 2. 古埃及 ========== */
const palm = (g, x, y, s, t) => at(g, x, y, s, () => { P(g, 'M-12 0Q-2 -120 14 -230L30 -228Q22 -110 16 0Z', '#a87a4f'); g.lineWidth = 3; for (let i = 1; i < 8; i++) { g.strokeStyle = '#6f4d33'; g.stroke(new Path2D(`M${-10 + i * 3} ${-i * 28}q12 8 24 0`)); } for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.35 + sin(t * 1.1 + i) * 0.03, X = 22 + cos(a) * 130, Y = -232 + sin(a) * 90 + 34; P(g, `M22 -232Q${22 + cos(a) * 70} ${-232 + sin(a) * 100 - 18} ${X} ${Y}Q${22 + cos(a) * 60} ${-232 + sin(a) * 66 + 16} 22 -232Z`, i % 2 ? '#4f9b62' : '#6db56f', 4); } for (const [a, b] of [[10, -216], [26, -210], [38, -218]]) P(g, circ(a, b, 9), '#c9722f', 3); });
const kilt = { skin: '#b97a4f', top: '#b97a4f', bottom: '#fffaf0', hair: '#231f26' };
export function egypt(ui, { k, t, at: A, dur }) {
  const { g, W, H } = ui, D = dur(0), a = A(0), rise = es((a - 0.25) / (D * 0.38)), fall = es((a - D * 0.5) / (D * 0.26)), w = rise - fall * 0.92, sow = a - D * 0.66;
  g.save(); g.translate(W / 2, 900); const z = 1.02 + k * 0.004; g.scale(z, z); g.translate(-W / 2, -900);
  g.fillStyle = grad(g, 0, 640, '#8fd3ea', '#dff1ea', '#ffe9bd'); g.fillRect(-20, -20, W + 40, 700); P(g, circ(800, 380, 74), '#fff3c4', 0); g.fillStyle = 'rgba(255,243,196,.35)'; g.fill(circ(800, 380, 118)); cloud(g, 240 + k * 8, 300, 0.9); cloud(g, 960 + k * 5, 210, 0.6);
  P(g, 'M-20 640Q180 560 380 610T800 590T1110 620V760H-20Z', '#e8c98d', 0);
  for (const [x, s] of [[330, 1], [560, 0.72], [160, 0.5]]) at(g, x, 640, s, () => { P(g, 'M-170 0L0 -210L150 0Z', '#f0d397', 5); P(g, 'M0 -210L150 0L46 0Z', '#cfa665', 0); g.strokeStyle = 'rgba(138,95,45,.35)'; g.lineWidth = 3; for (let i = 1; i < 6; i++) { const y = -210 + i * 35; g.beginPath(); g.moveTo(-170 * i / 6, y); g.lineTo(150 * i / 6, y); g.stroke(); } P(g, 'M-170 0L0 -210L150 0Z', null, 5); });
  P(g, 'M-20 648Q300 626 600 644T1110 636V720H-20Z', '#8db96a', 4); for (let i = 0; i < 9; i++) palm(g, 620 + i * 62 + (i % 3) * 14, 662 + (i % 2) * 8, 0.42 + (i % 3) * 0.06, t);
  // 泛濫平原：退水後變深色
  const soil = blend('#d9b178', '#6d4c3a', es(a / (D * 0.6))); g.fillStyle = soil; g.fillRect(-20, 700, W + 40, H); g.strokeStyle = 'rgba(40,22,14,.28)'; g.lineWidth = 7; for (let i = 0; i < 16; i++) { const y = 850 + Math.pow(i / 15, 1.5) * 1050; g.beginPath(); for (let x = -20; x <= W + 20; x += 60) g.lineTo(x, y + sin(x * 0.01 + i) * 6); g.stroke(); }
  // 種子發芽
  const sp = (n, r) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) { const y = 900 + j * 62 + (j > 3 ? 12 : 0), x = 40 + i * 100 + (j % 2) * 50 + r() * 16, q = (sow - 0.5) - (W - x) / 900 - j * 0.06, s = bk(q / 0.45) * (0.55 + j * 0.12); if (q > 0) at(g, x, y, s, () => { P(g, 'M0 0Q-3 -22 0 -40', null, 5, '#5b8f3a'); P(g, 'M0 -34Q-30 -42 -32 -64Q-4 -62 0 -34Z', '#9ad26a', 3.5); P(g, 'M0 -34Q28 -44 30 -66Q4 -62 0 -34Z', '#7fc058', 3.5); }); } }; sp(0, rng(5));
  // 水位
  const L = 790 + 330 * w, edge = (x) => L + sin(x * 0.012 + t * 1.6) * 10 + sin(x * 0.031 - t) * 5, p = new Path2D(); p.moveTo(-20, 706); p.lineTo(W + 20, 706); for (let x = W + 20; x >= -20; x -= 30) p.lineTo(x, edge(x)); p.closePath(); g.fillStyle = grad(g, 700, L, '#7fcfe0', '#2f9fc4'); g.fill(p); g.lineWidth = 9; g.strokeStyle = '#f2fdff'; g.beginPath(); for (let x = -20; x <= W + 20; x += 30) g.lineTo(x, edge(x)); g.stroke(); g.save(); g.clip(p); shimmer(g, 0, W, 716, L, t, 60); g.restore();
  for (const [x, i] of [[60, 1], [1010, 2], [930, 3]]) at(g, x, L + 26, 1, () => grass(g, 0, 0, 0.9, t, '#6fae5b', i));
  // 農民：先看水，再播種
  if (sow < 0) { person(g, 300, 1235, 1.12, { ...kilt, armF: [[34, -8], [46, -58]], armB: [[-22, 40], [-26, 82]], headTilt: -0.05 }); person(g, 500, 1250, 0.94, { ...kilt, skin: '#a9693f', top: '#a9693f', armF: [[44, 6], [96, -14 + sin(t * 3) * 5]], armB: [[-20, 40], [-8, 84]] }); }
  else { const wk = (x, y, s, ph, o) => { const c = t * 5 + ph, l = sin(c) * 26, th = sin(t * 5 / 1 + ph); person(g, x, y, s, { ...kilt, ...o, flip: -1, lean: 0.1, legF: [[l * 0.7 + 4, 62], [l, 126 - Math.max(0, cos(c)) * 12]], legB: [[-l * 0.7 + 4, 62], [-l, 126 - Math.max(0, -cos(c)) * 12]], armB: [[-14, 44], [22, 62]], armF: [[42, 10 + th * 14], [84 + th * 18, -8 + th * 34]], itemB: (h, a) => P(h, `M${a[0] - 30} ${a[1] - 10}h62q-4 44 -31 44t-31 -44z`, '#d9a860', 5) }); const r = rng(9); for (let i = 0; i < 16; i++) { const q = (t * 0.9 + ph + r()) % 1, vx = 90 + r() * 170, X = x - (90 + q * vx) * s, Y = y - 232 * s + (-90 * q + 330 * q * q) * s; g.fillStyle = '#f7d77b'; g.strokeStyle = INK; g.lineWidth = 2; const d = circ(X, Y, 6.5 * s, 4.6 * s); g.fill(d); g.stroke(d); } }; wk(790 - sow * 85, 1235, 1.12, 0, {}); wk(560 - sow * 62, 1060, 0.72, 2, { skin: '#a9693f', top: '#a9693f' }); }
  g.restore();
  if (A(1) < 0) pill(ui, a - 0.5, w > 0.4 && fall < 0.5 ? '漲水' : fall >= 0.5 ? (sow > 0.2 ? '播種' : '退水') : '尼羅河', 190, 275, 50, '#0B4F6C');
  const c = A(1) + 0.05; if (c > 0) at(g, W / 2, 650, bk(c / 0.4), () => { // 河流月曆
    g.fillStyle = 'rgba(11,59,82,.28)'; g.fill(rr(-438, -318, 900, 680, 26)); P(g, rr(-450, -335, 900, 680, 26), '#fff6df', 8); P(g, 'M-450 -309Q-450 -335 -424 -335H424Q450 -335 450 -309V-222H-450Z', '#1597C9', 8); for (const x of [-360, -230, 230, 360]) { P(g, rr(x - 13, -372, 26, 78, 13), '#FFF8EC', 6); } ui.text('河流月曆', 0, -246, 62, { color: '#fff', align: 'center' });
    const on = Math.floor(cl((c - 0.5) / 0.75, 0, 2)); [['漲水', (h) => wave3(h, '#1597C9')], ['播種', (h) => { P(h, 'M-66 46Q0 14 66 46Z', '#7b563f'); P(h, 'M0 36Q-4 -4 0 -24', null, 9, '#5b8f3a'); P(h, 'M0 -14Q-52 -24 -54 -66Q-6 -62 0 -14Z', '#9ad26a'); P(h, 'M0 -14Q48 -28 50 -70Q6 -64 0 -14Z', '#7fc058'); }], ['收成', wheat]].forEach(([n, d], i) => { const x = -290 + i * 290, hot = i === on; g.save(); g.translate(x, 40); const m = hot ? 1.07 : 1; g.scale(m, m); P(g, rr(-128, -220, 256, 372, 22), hot ? '#CDEFFF' : '#fdeccb', hot ? 9 : 5, hot ? '#1597C9' : '#c9a76a'); at(g, 0, -62, 1.12, d); ui.text(n, 0, 122, 54, { align: 'center' }); g.restore(); if (i < 2) { g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = 'round'; g.stroke(new Path2D(`M${x + 138} 10l14 15l-14 15`)); } });
  });
}

/* ========== 3. 淡水河與大稻埕 ========== */
function junk(g, x, y, s, t, ph, c1, c2) { at(g, x, y + sin(t * 1.3 + ph) * 7 * s, s, () => {
  g.save(); g.globalAlpha = 0.22; g.fillStyle = '#0B3B52'; g.beginPath(); g.ellipse(0, 34, 230, 20, 0, 0, TAU); g.fill(); g.restore();
  const sail = (x0, h, w, c) => { g.lineWidth = 11; g.strokeStyle = '#6a4630'; g.stroke(new Path2D(`M${x0} -40V${-h - 60}`)); P(g, `M${x0 - w * 0.34} -86Q${x0 - w * 0.46} ${-h * 0.6} ${x0 - w * 0.2} ${-h - 34}L${x0 + w * 0.42} ${-h * 0.86}Q${x0 + w * 0.76} ${-h * 0.5} ${x0 + w * 0.62} -80Z`, c); g.save(); g.lineWidth = 4; g.strokeStyle = 'rgba(70,35,20,.65)'; for (let i = 1; i < 6; i++) { const f = i / 6, yy = -84 - (h - 50) * f; g.beginPath(); g.moveTo(x0 - w * (0.39 - 0.02 * i), yy); g.lineTo(x0 + w * (0.69 - f * 0.2), yy + 10); g.stroke(); } g.restore(); };
  sail(-96, 230, 150, c2); sail(34, 330, 210, c1); P(g, 'M34 -390l54 14l-54 16z', '#E4572E', 4);
  P(g, 'M-230 -58Q-200 -20 -170 28H150Q206 -8 236 -84L176 -62Q0 -30 -170 -50Z', '#9a633d', 6); P(g, 'M-196 -14Q0 14 206 -28L190 -4Q0 34 -184 6Z', '#f3e3c3', 4); P(g, 'M110 -62h70v-46h-70z', '#c98a55', 5); P(g, circ(198, -46, 13), '#fff', 4); g.fillStyle = INK; g.fill(circ(202, -45, 6));
  g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineCap = 'round'; g.stroke(new Path2D('M-190 38q40 14 90 4M60 42q60 10 120 -8')); }, sin(t * 1.1 + ph) * 0.018); }
function shop(g, x, y, i, t) { const c = ['#c9694a', '#d98a5f', '#b9563e', '#cf7a52'][i % 4], w = 240; g.save(); g.translate(x, y); P(g, `M0 0V-470H${w}V0Z`, c, 6);
  g.save(); g.beginPath(); g.rect(3, -467, w - 6, 464); g.clip(); g.strokeStyle = 'rgba(90,30,20,.22)'; g.lineWidth = 3; for (let r = 0; r < 16; r++) { const yy = -r * 30; g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); for (let b = 0; b < 6; b++) { g.beginPath(); g.moveTo(b * 48 + (r % 2) * 24, yy); g.lineTo(b * 48 + (r % 2) * 24, yy - 30); g.stroke(); } } g.restore();
  P(g, [`M-8 -470H${w + 8}V-496H-8ZM20 -496V-540Q${w / 2} ${-610 - (i % 2) * 24} ${w - 20} -540V-496Z`, `M-8 -470H${w + 8}V-496H-8ZM14 -496V-556H${w / 2 - 44}Q${w / 2} -610 ${w / 2 + 44} -556H${w - 14}V-496Z`][i % 2], '#f3dfc0', 6); P(g, circ(w / 2, -540, 17), c, 4);
  P(g, `M-4 -250H${w + 4}V-228H-4Z`, '#f3dfc0', 5); for (const xx of [30, 92, 154]) { P(g, `M${xx} -284V-388Q${xx + 28} -424 ${xx + 56} -388V-284Z`, '#f3dfc0', 5); P(g, `M${xx + 10} -290V-382Q${xx + 28} -404 ${xx + 46} -382V-290Z`, '#2f6f7d', 4); g.strokeStyle = '#f3dfc0'; g.lineWidth = 4; g.stroke(new Path2D(`M${xx + 28} -394V-290M${xx + 10} -340h36`)); }
  P(g, `M22 0V-140Q${w / 2} -232 ${w - 22} -140V0Z`, '#4b2d28', 6); P(g, `M38 0V-60H${w - 38}V0Z`, '#a8764a', 4); for (let j = 0; j < 4; j++) P(g, circ(60 + j * 40, -72, 17, 13), ['#e9c46a', '#8dbb6a', '#e08a5a', '#f1e2bd'][(j + i) % 4], 3.5);
  const sw = sin(t * 1.6 + i) * 0.06; for (const xx of [44, w - 44]) at(g, xx, -178, 1, () => { g.lineWidth = 4; g.strokeStyle = INK; g.stroke(new Path2D('M0 -20V4')); P(g, circ(0, 28, 21, 25), '#E4572E', 4); P(g, 'M-10 2h20v7h-20zM-10 48h20v7h-20z', '#f0c14b', 3); }, sw); g.restore(); }
const crate = (g, x, y, s = 1) => at(g, x, y, s, () => { P(g, 'M-40 0V-62H40V0Z', '#d6a262'); g.lineWidth = 4; g.strokeStyle = '#8a5d33'; g.stroke(new Path2D('M-36 -20H36M-36 -42H36')); P(g, circ(0, -31, 17), '#FFF8EC', 3); P(g, 'M-9 -29Q0 -44 9 -31Q2 -20 -9 -29Z', '#4f9b62', 2.5); });
export function port(ui, { k, t, at: A, dur }) {
  const { g, W, H } = ui, q = A(1), pan = es((q - dur(1) * 0.42) / 1.25), ox = -pan * 1080; g.fillStyle = grad(g, 0, 700, '#7cc7e6', '#d5eef0', '#ffe7c4'); g.fillRect(0, 0, W, H);
  g.save(); g.translate(ox * 0.25, 0); cloud(g, 210 + k * 10, 320, 1.1); cloud(g, 850 + k * 7, 250, 0.8); cloud(g, 1250 + k * 7, 330, 1); P(g, circ(880, 420, 60), '#fff6d0', 0);
  P(g, 'M-40 730L60 640Q150 560 230 590Q300 500 390 470Q470 440 540 500Q600 540 660 530Q760 590 880 640L1500 700V760H-40Z', '#7fb3b0', 5); P(g, 'M-40 730L60 640Q150 560 230 590Q250 640 330 620Q360 690 470 660Q560 710 700 690L900 740Z', '#6a9f9f', 0); g.restore();
  g.save(); g.translate(ox * 0.55, 0); P(g, 'M-20 742Q200 712 460 730T980 722T1700 730V790H-20Z', '#8fc07a', 5); for (let i = 0; i < 9; i++) tree(g, 40 + i * 190 + (i % 3) * 40, 744, 0.4 + (i % 3) * 0.08, '#6fb07a', '#569562'); g.restore();
  g.fillStyle = grad(g, 750, 1920, '#a5dbe2', '#4aaeca', '#1f7fa6'); g.fillRect(0, 752, W, H); shimmer(g, 0, W, 770, 1900, t, 90, 13);
  g.save(); g.translate(ox, 0); junk(g, 800 - k * 9, 860, 0.5, t, 2, '#e6c79a', '#d9b27e'); junk(g, 200 + k * 10, 930, 0.62, t, 0.5, '#d9905a', '#e8c08a'); junk(g, 560 + k * 16, 1150, 1.05, t, 1.4, '#c96f45', '#dfa06a'); g.restore();
  // 碼頭
  g.save(); g.translate(ox + 1080, 0); if (pan > 0) { P(g, 'M70 1010H1200V1980H70Z', '#d9c6a3', 6); P(g, 'M70 1010H1200V1040H70Z', '#efe0c0', 5); for (let i = 0; i < 4; i++) shop(g, 130 + i * 246, 1012, i, t); P(g, 'M40 1190H1200V1980H40Z', '#b99a76', 6); P(g, 'M40 1190H1200V1224H40Z', '#e2cba2', 5); g.strokeStyle = 'rgba(80,55,35,.4)'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(80 + i * 130, 1226); g.lineTo(60 + i * 136, 1920); g.stroke(); }
    const walk = (x0, y, s, v, o) => { const c = t * 5 + x0, l = sin(c) * 24, x = x0 + v * Math.max(0, q - 1.6) * 60; person(g, x, y, s, { pants: '#3f6a80', bottom: null, robe: 1, flip: Math.sign(v) || 1, legF: [[l * 0.7 + 4, 62], [l, 128 - Math.max(0, cos(c)) * 10]], legB: [[-l * 0.7 + 4, 62], [-l, 128 - Math.max(0, -cos(c)) * 10]], ...o }); };
    walk(420, 1130, 0.58, 0.5, { top: '#f3ead6', armF: [[24, 34], [42, 58]] }); walk(980, 1136, 0.6, -0.6, { top: '#86b8a8', armF: [[24, 34], [40, 60]], bun: 1 });
    walk(170, 1262, 0.95, 0.6, { top: '#f6efe0', hat: coneHat, armF: [[40, 20], [66, 22]], armB: [[36, 28], [60, 40]], item: (h) => crate(h, 92, -168, 0.92) }); walk(800, 1262, 0.92, -0.35, { top: '#d9a25e', armF: [[40, 18], [64, 24]], armB: [[34, 28], [58, 40]], item: (h) => crate(h, 92, -168, 0.92) });
    crate(g, 500, 1190, 0.9); crate(g, 420, 1190, 0.9); crate(g, 460, 1134, 0.9); }
  g.restore();
  pill(ui, q - 0.25 > 0 && pan < 0.5 ? q - 0.25 : -1, '淡水河', 200, 290, 54, '#0B4F6C'); pill(ui, pan > 0.55 ? q - dur(1) * 0.42 - 0.7 : -1, '大稻埕碼頭', 270, 290, 54, '#a8432a');
}

/* ========== 4. 水圳與稻田 ========== */
const twP = (() => { const p = new Path2D(); TAIWAN.forEach(([x, y], i) => { const X = (x - 120.95) * 0.91 * 100, Y = -(y - 23.6) * 100; i ? p.lineTo(X, Y) : p.moveTo(X, Y); }); p.closePath(); return p; })();
const twXY = (lo, la) => [(lo - 120.95) * 91, -(la - 23.6) * 100];
export function field(ui, { k, t, at: A, dur }) {
  const { g, W, H } = ui, a = A(0), flow = es((a - 0.35) / (dur(0) + 0.5)), wet = es((a - dur(0) * 0.8) / 1.3), gr = es((A(1) + 0.2) / (dur(1) * 0.9 + 0.2)), full = es((A(2) + 0.1) / 1), HZ = 640;
  g.fillStyle = grad(g, 0, HZ, '#7fd0ee', '#d9f3ee', '#fff3d2'); g.fillRect(0, 0, W, HZ + 40); cloud(g, 250 + k * 9, 250, 1); cloud(g, 830 + k * 6, 330, 1.2); cloud(g, 640 + k * 5, 180, 0.6);
  P(g, 'M-20 650V520Q120 420 240 470Q340 380 470 440Q600 340 720 430Q860 380 960 470Q1040 450 1110 510V650Z', '#8fc4bd', 5); P(g, 'M-20 660V590Q140 540 300 580Q460 530 620 575Q800 530 1110 590V660Z', '#7bb58a', 5);
  g.fillStyle = '#b98d5e'; g.fillRect(0, HZ, W, H); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(new Path2D(`M0 ${HZ}H${W}`));
  // 透視：d=0 地平線、d=1 腳邊；u 是左右
  const Y = (d) => HZ + Math.pow(d, 1.75) * 1330, X = (u, d) => 560 + u * (46 + Math.pow(d, 1.6) * 1150);
  const quad = (u0, u1, d0, d1) => { const p = new Path2D(), n = 5; for (let i = 0; i <= n; i++) { const d = mix(d0, d1, i / n); p.lineTo(X(u0, d), Y(d)); } for (let i = n; i >= 0; i--) { const d = mix(d0, d1, i / n); p.lineTo(X(u1, d), Y(d)); } p.closePath(); return p; };
  const rows = [0.04, 0.2, 0.37, 0.56, 0.78, 1.02], cols = [[-2.6, -1.28], [-1.22, -0.26], [0.26, 1.22], [1.28, 2.6]];
  const paddies = []; for (let i = 0; i < rows.length - 1; i++) for (const [u0, u1] of cols) paddies.push([u0, u1, rows[i] + 0.008, rows[i + 1] - 0.012 - i * 0.002, i]);
  for (const [u0, u1, d0, d1, i] of paddies) { const w = es(wet * 2.2 - i * 0.22), p = quad(u0, u1, d0, d1); P(g, p, blend('#9a6f49', '#9fdbe6', w), 0); if (w > 0.05) { g.save(); g.clip(p); g.globalAlpha = w * 0.5; g.fillStyle = grad(g, Y(d0), Y(d1), '#e8fbff', '#7cc6da'); g.fillRect(0, Y(d0), W, Y(d1) - Y(d0)); shimmer(g, 0, W, Y(d0), Y(d1), t, 10, 3 + i, '#fff', 0.7 * (1 - gr)); g.restore(); } P(g, p, null, 4 + i, '#6f8f4a'); }
  // 秧苗
  const tuft = (x, y, s, sh) => { const b = sin(t * 1.9 - x * 0.006 - y * 0.004) * 7 * full, h = mix(24, 52, full) * sh, c1 = blend('#8ed16a', '#d8c24a', full * 0.62); g.fillStyle = c1; g.strokeStyle = blend('#3c7a4a', '#7a6a24', full * 0.6); g.lineWidth = 2.2; g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(-15, -h * 0.6, -24 + b, -h * 0.86); g.quadraticCurveTo(-8, -h * 0.6, -3, -h * 0.3); g.quadraticCurveTo(-2, -h * 0.8, 2 + b, -h * 1.1); g.quadraticCurveTo(6, -h * 0.7, 5, -h * 0.3); g.quadraticCurveTo(12, -h * 0.6, 26 + b, -h * 0.8); g.quadraticCurveTo(15, -h * 0.4, 9, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); };
  if (gr > 0) for (const [u0, u1, d0, d1, i] of paddies) { const n = 4, m = 9; for (let r = 0; r < n; r++) { const d = mix(d0, d1, (r + 0.7) / n), y = Y(d); if (y > 1990) continue; for (let c = 0; c < m; c++) { const x = X(mix(u0, u1, (c + 0.5) / m), d); if (x < -30 || x > W + 30) continue; const g0 = bk((gr * 2.4 - i * 0.22 - Math.abs(c - m / 2) * 0.03) / 0.5); if (g0 > 0) tuft(x, y, mix(0.35, 2.3, Math.pow(d, 1.2)), g0); } } }
  // 水圳
  P(g, quad(-0.2, 0.2, 0, 1.04), '#d9d2c0', 6); const cn = quad(-0.13, 0.13, 0, 1.04); P(g, cn, '#8d7a62', 4); g.save(); g.clip(cn); const fy = mix(HZ, 1960, flow); g.fillStyle = grad(g, HZ, 1900, '#9fe0ee', '#2f9fc4', '#1580ad'); g.fillRect(0, HZ, W, fy - HZ); if (flow < 1) { g.fillStyle = '#f2fdff'; for (let i = 0; i < 9; i++) g.fill(circ(X(-0.13 + i * 0.033, Math.pow((fy - HZ) / 1330, 1 / 1.75)), fy + sin(t * 9 + i) * 7, 12 + 20 * flow)); }
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineCap = 'round'; const r = rng(21); for (let i = 0; i < 46; i++) { const d = (r() + t * 0.16) % 1, y = Y(d); if (y > fy) { r(); continue; } const u = (r() - 0.5) * 0.2, L = 14 + d * 80; g.globalAlpha = 0.75 * sin(d * Math.PI); g.lineWidth = 2 + d * 7; g.beginPath(); g.moveTo(X(u, d), y); g.lineTo(X(u, cl(d + 0.02)), y + L * 0.7); g.stroke(); } g.restore();
  // 水門
  const gd = 0.34, gx0 = X(-0.2, gd), gx1 = X(0.2, gd), gy = Y(gd); P(g, `M${gx0 - 22} ${gy + 8}v-150h26v150zM${gx1 - 4} ${gy + 8}v-150h26v150z`, '#cfc6b2', 5); P(g, `M${gx0 - 34} ${gy - 142}H${gx1 + 34}v-24H${gx0 - 34}z`, '#b9ae97', 5); const up = es((a - 0.1) / 0.7) * 58; P(g, `M${gx0 + 6} ${gy - 60 - up}H${gx1 - 6}v60H${gx0 + 6}z`, '#4f8fa0', 5); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(new Path2D(`M${(gx0 + gx1) / 2} ${gy - 60 - up}V${gy - 190}`)); P(g, circ((gx0 + gx1) / 2, gy - 190, 20, 9), '#E4572E', 4);
  if (A(1) < 0) person(g, 205, 1235, 1.05, { skin: '#d79c70', top: '#f3ead6', bottom: null, pants: '#4d7488', robe: 1, hat: coneHat, armF: [[44, 28 + sin(t * 5) * 10], [70, 62 + sin(t * 5) * 18]], armB: [[34, 34], [62, 76 + sin(t * 5) * 14]], lean: 0.14, item: (h, p) => { h.save(); h.translate(...p); h.rotate(0.55 + sin(t * 5) * 0.12); P(h, 'M-6 -90h12V96h-12z', '#b07a45', 4); P(h, 'M-26 92h52v18q-26 16 -52 0z', '#8b9aa2', 4); h.restore(); } });
  // 小地圖：兩條圳在哪裡
  const m = A(1); if (m > -0.1 && A(2) < 0.2) { const s = bk((m + 0.1) / 0.3) * (A(2) > 0 ? 1 - A(2) / 0.2 : 1); at(g, 540, 560, s, () => { P(g, rr(-470, -330, 940, 640, 34), 'rgba(255,248,236,.95)', 8); g.save(); g.translate(-262, -4); g.scale(1.5, 1.5); g.shadowColor = 'rgba(11,59,82,.25)'; g.shadowOffsetY = 6; P(g, twP, '#8FE3CF', 3.2); g.restore();
      const two = [['瑠公圳', '台北', 121.54, 25.02, 0.05, -160], ['嘉南大圳', '雲林・嘉義・台南', 120.35, 23.35, dur(1) * 0.48, 90]]; two.forEach(([n, w, lo, la, d, yy]) => { const q = m - d; if (q < 0) return; const [x, y] = twXY(lo, la), px = -262 + x * 1.5, py = -4 + y * 1.5; g.save(); g.globalAlpha = cl(q * 5); g.lineWidth = 6; g.strokeStyle = '#1597C9'; g.stroke(new Path2D(`M${px} ${py}L-40 ${yy}`)); g.restore(); at(g, px, py, bk(q / 0.3), () => { P(g, circ(0, 0, 17), '#E4572E', 5, '#fff'); }); at(g, 200, yy, bk((q - 0.05) / 0.3), () => { P(g, rr(-240, -88, 470, 176, 24), '#0B4F6C', 0); ui.text(n, -4, 0, 74, { color: '#fff', align: 'center' }); ui.text(w, -4, 58, 40, { color: '#CDEFFF', align: 'center' }); }); }); }); }
}

/* ========== 5. 現代生活 ========== */
function kitchen(ui, k, t) { const { g, W, H } = ui; g.fillStyle = grad(g, 0, 1200, '#e8f6f3', '#cfeae4'); g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(23,190,187,.22)'; g.lineWidth = 5; for (let x = 0; x < W; x += 135) g.stroke(new Path2D(`M${x} 0V1100`)); for (let y = 60; y < 1100; y += 135) g.stroke(new Path2D(`M0 ${y}H${W}`));
  // 窗外的河
  P(g, rr(120, 215, 600, 420, 20), '#FFF8EC', 7); const win = rr(148, 243, 544, 364, 8); P(g, win, '#bfe8f4', 5); g.save(); g.clip(win); cloud(g, 300 + k * 10, 330, 0.7); P(g, 'M140 480Q240 400 360 450T600 420T700 460V620H140Z', '#8fc4a8', 4); P(g, 'M430 470Q380 510 470 540Q560 575 400 620H640Q700 560 560 525Q470 500 500 470Z', '#3fa9cd', 4); shimmer(g, 430, 600, 480, 610, t, 14, 4); g.restore(); g.lineWidth = 12; g.strokeStyle = '#FFF8EC'; g.stroke(new Path2D('M420 246V604')); P(g, 'M100 632H740V662H100Z', '#f3dfc0', 6);
  P(g, 'M-20 1090H1100V1960H-20Z', '#d8b88e', 7); P(g, 'M-20 1090H1100V1130H-20Z', '#efd9b4', 5);
  // 水槽、水龍頭
  P(g, 'M640 1096H1040L1005 1240H675Z', '#c9d6da', 6); P(g, 'M664 1110H1016L996 1210H686Z', '#a5b7bd', 4);
  P(g, 'M930 1096V760Q930 660 830 660Q745 660 745 745V782H797V748Q797 712 832 712Q878 712 878 766V1096Z', '#dfe9ec', 7); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(new Path2D('M898 1080V770Q894 690 836 680Q908 684 914 770V1080Z')); P(g, 'M735 780H807V806H735Z', '#c4d2d7', 5); P(g, 'M868 640h72v-26h-72z', '#1597C9', 5); P(g, 'M894 660v-24h20v24z', '#c4d2d7', 4); P(g, 'M860 1070H948V1100H860Z', '#c4d2d7', 5);
  const f = es((k - 0.35) / 0.4), lv = es((k - 0.5) / 2), top = 1078 - 130 * lv; if (f > 0) { const yb = mix(806, top, f); g.fillStyle = '#7fd0ea'; g.beginPath(); g.moveTo(752, 806); g.lineTo(790, 806); for (let y = 806; y <= yb; y += 12) g.lineTo(786 + sin(y * 0.06 - t * 16) * 3, y); for (let y = yb; y >= 806; y -= 12) g.lineTo(756 + sin(y * 0.05 - t * 14) * 3, y); g.closePath(); g.fill(); g.lineWidth = 4; g.strokeStyle = '#1597C9'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(764, 812, 7, Math.max(0, yb - 822)); }
  const gl = new Path2D('M690 900H852L836 1096H706Z'); g.save(); g.clip(gl); g.fillStyle = 'rgba(80,185,220,.75)'; g.beginPath(); for (let x = 680; x <= 860; x += 12) g.lineTo(x, top + sin(x * 0.08 + t * 7) * 5); g.lineTo(860, 1100); g.lineTo(680, 1100); g.fill(); const r = rng(6); for (let i = 0; i < 12; i++) { const q = (t * 0.8 + r()) % 1; g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(circ(720 + r() * 100, 1090 - q * (1090 - top), 4 + r() * 5)); } g.restore(); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(gl); P(g, gl, null, 6); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(new Path2D('M708 916h16l10 160h-14z'));
  // 飯
  const b = bk((k - 0.8) / 0.35); at(g, 330, 1096, b, () => { P(g, 'M-150 -128Q-140 -236 -60 -226Q0 -268 60 -226Q140 -236 150 -128Z', '#fffdf6', 6); const q = rng(8); g.fillStyle = '#e9e2cf'; for (let i = 0; i < 22; i++) { g.save(); g.translate(-110 + q() * 220, -150 - q() * 60); g.rotate(q() * 3); g.fill(circ(0, 0, 9, 4)); g.restore(); } P(g, 'M-172 -134H172Q164 -20 70 -12V0H-70V-12Q-164 -20 -172 -134Z', '#1597C9', 7); g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke(new Path2D('M-128 -76q21 -22 42 0t42 0t42 0t42 0t42 0t42 0')); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const s = (t * 0.4 + i / 3) % 1; g.globalAlpha = sin(s * Math.PI) * 0.75; g.lineWidth = 11; g.beginPath(); for (let j = 0; j < 9; j++) g.lineTo(-60 + i * 60 + sin(j * 0.8 + t * 2 + i) * 12, -262 - s * 60 - j * 11); g.stroke(); } g.globalAlpha = 1; });
  pill(ui, k - 0.95, '喝的水', 850, 545, 46, '#0B4F6C'); pill(ui, k - 1.35, '吃的米', 330, 745, 46, '#0B4F6C'); }
function park(ui, k, t) { const { g, W, H } = ui; g.fillStyle = grad(g, 0, 620, '#7ccbf0', '#d8f2f2'); g.fillRect(0, 0, W, H); cloud(g, 220 + k * 12, 270, 1.1); cloud(g, 820 + k * 8, 350, 0.8); P(g, circ(900, 235, 58), '#fff4c0', 0);
  const r = rng(17); for (let i = 0; i < 15; i++) { const h = 70 + r() * 170, x = i * 78 - 20; P(g, `M${x} 640V${640 - h}h62V640Z`, ['#bcd8df', '#a9cbd6', '#cfe2e4'][i % 3], 4); g.fillStyle = 'rgba(255,255,255,.7)'; for (let y = 640 - h + 18; y < 610; y += 30) { g.fillRect(x + 12, y, 13, 14); g.fillRect(x + 37, y, 13, 14); } }
  P(g, 'M-20 650Q300 610 620 640T1110 630V700H-20Z', '#7fbd83', 5); g.fillStyle = grad(g, 680, 930, '#9bdcea', '#3aa6cb'); g.fillRect(0, 680, W, 260); shimmer(g, 0, W, 690, 915, t, 60, 19);
  // 橋
  g.lineCap = 'butt'; P(g, 'M-20 690H1100V722H-20Z', '#f3f0e6', 5); for (const x of [40, 390, 740]) { P(g, `M${x} 692Q${x + 165} 480 ${x + 330} 692`, null, 26, INK); P(g, `M${x} 692Q${x + 165} 480 ${x + 330} 692`, null, 15, '#E4572E'); for (let i = 1; i < 8; i++) { const u = i / 8, y = 692 - 4 * 106 * u * (1 - u); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(new Path2D(`M${x + 330 * u} ${y}V692`)); } P(g, `M${x - 16} 722h32v86h-32z`, '#dcd8ca', 5); }
  P(g, 'M-20 930Q260 890 560 915T1110 900V1960H-20Z', '#9bd27c', 6); P(g, 'M-20 1060Q400 1010 1110 1046V1200Q500 1160 -20 1224Z', '#e9a08a', 6); g.save(); g.setLineDash([54, 40]); g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke(new Path2D('M-20 1142Q450 1086 1110 1124')); g.restore(); P(g, 'M-20 1240Q500 1180 1110 1218V1960H-20Z', '#86c56c', 5);
  tree(g, 130, 960, 1.35, '#6fbb72', '#549b5e'); tree(g, 965, 945, 1.1, '#83c878', '#62a865'); for (let i = 0; i < 9; i++) grass(g, 60 + i * 125, 1292 + (i % 2) * 24, 0.8, t, i % 2 ? '#6fb35d' : '#5a9f55', 30 + i);
  // 單車
  const bike = (x, y, s, c, o) => at(g, x, y, s, () => { const a = t * 6; for (const X of [-92, 92]) { P(g, circ(X, -58, 56), 'rgba(255,255,255,.35)', 11); g.lineWidth = 3; for (let i = 0; i < 6; i++) { const b = a + i * TAU / 6; g.beginPath(); g.moveTo(X, -58); g.lineTo(X + cos(b) * 52, -58 + sin(b) * 52); g.stroke(); } } g.lineWidth = 15; g.strokeStyle = INK; const f = new Path2D('M-92 -58L-34 -142H60L92 -58M-34 -142L0 -58L60 -142M0 -58H-92M60 -142L52 -176H84M-34 -142L-42 -166'); g.stroke(f); g.lineWidth = 8; g.strokeStyle = c; g.stroke(f); P(g, 'M-68 -172h48q6 12 -8 14h-34z', '#33424a', 4);
    const ft = (p) => [cos(a + p) * 24, -58 + sin(a + p) * 24], leg = (p, cc) => { const [fx, fy] = ft(p); limb(g, [[-40, -186], [34, -146 + sin(a + p) * 10], [fx, fy]], 24, cc); P(g, `M${fx - 10} ${fy - 6}h32q6 13 -5 13h-27z`, '#fff', 4); }; leg(3.14, '#33607a'); P(g, 'M-66 -178Q-52 -290 2 -304L34 -284Q14 -210 -14 -172Z', o.top, 5); leg(0, '#3f7391'); limb(g, [[8, -282], [40, -228], [74, -180]], 19, o.skin); g.save(); g.translate(34, -342); P(g, 'M-34 -4C-34 -42 36 -46 38 -4C39 12 28 36 8 36C-18 36 -34 20 -34 -4Z', o.skin); if (o.long) P(g, `M-32 -6Q-70 ${20 + sin(t * 6) * 6} -84 ${8 + sin(t * 5) * 10}Q-60 44 -22 34Z`, o.hair, 5); P(g, 'M-38 4Q-42 -20 -34 -30L36 -30Q22 -12 -6 -14Q-14 6 -26 12Z', o.hair, 5); P(g, 'M-42 -18C-44 -66 42 -72 46 -20Z', c, 6); g.fillStyle = INK; g.fill(circ(20, 0, 3.6, 5.6)); g.lineWidth = 3; g.strokeStyle = '#a5523f'; g.stroke(new Path2D('M14 17Q22 24 29 16')); g.restore(); });
  bike(250 + k * 95, 1100, 0.72, '#17BEBB', { top: '#ffd77a', skin: '#efc19c', hair: '#4a342c', long: 1 }); bike(-140 + k * 185, 1196, 0.98, '#E4572E', { top: '#CDEFFF', skin: '#e8b48c', hair: '#2b2a33' });
  pill(ui, k - 0.4, '河濱公園', 240, 440, 50, '#0B4F6C'); }
const fish = (g, x, y, s, t, c, d = 1) => at(g, x, y, s, () => { g.scale(d, 1); const w = sin(t * 7 + x) * 9; g.fillStyle = 'rgba(11,59,82,.2)'; g.fill(circ(4, 26, 46, 10)); P(g, `M-40 0Q-64 ${-22 + w} -76 ${-20 + w}Q-66 ${w} -76 ${20 + w}Q-62 ${20 + w} -40 0Z`, c, 4); P(g, 'M-46 0Q0 -32 46 -4Q52 0 46 5Q0 28 -46 0Z', c, 4); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(new Path2D('M-34 3Q4 22 42 5Q0 12 -34 3Z')); g.fillStyle = INK; g.fill(circ(32, -4, 4.4)); });
function stream(ui, k, t, k3) { const { g, W, H } = ui; g.fillStyle = grad(g, 0, 560, '#a9e0ee', '#e6f6e6'); g.fillRect(0, 0, W, H); P(g, 'M-20 600Q100 380 300 420Q420 280 640 370Q820 290 1110 440V640H-20Z', '#8fc9a4', 5); P(g, 'M-20 640Q200 500 420 560Q700 480 1110 570V700H-20Z', '#75b886', 5); for (const [x, s] of [[60, 1.3], [230, 1], [880, 1.2], [1030, 1.45]]) tree(g, x, 660, s, '#66b274', '#4c935c');
  P(g, 'M-20 660Q300 620 620 650T1110 640V1960H-20Z', '#a6d886', 5);
  const wt = new Path2D('M1110 700Q830 692 720 735Q620 780 700 825Q770 872 620 918Q470 955 330 988Q120 1050 -20 1080V1960H1110Z'); P(g, wt, null, 34, '#e8dcc0'); P(g, wt, grad(g, 700, 1920, '#a9e6ea', '#5cc3d6', '#2f9fc4'), 6); g.save(); g.clip(wt); const r = rng(23); for (let i = 0; i < 46; i++) { const x = r() * W, y = 780 + r() * 800, s = 14 + r() * 30; g.globalAlpha = 0.45; g.fillStyle = ['#8fb9b4', '#b7c9ae', '#d9cfae', '#7aa6ac'][i % 4]; g.fill(circ(x, y, s * 1.4, s * 0.8)); } g.globalAlpha = 1; shimmer(g, 0, W, 760, 1500, t, 46, 29);
  const calm = es(k3 / 0.8); for (let i = 0; i < 7; i++) { const sp = 0.25 + (i % 3) * 0.1, d = i % 2 ? -1 : 1, x = 650 + sin(t * sp + i * 1.7) * (190 + i * 26), y = 1010 + (i % 4) * 66 + sin(t * 0.8 + i) * 14; fish(g, x, y, 0.62 + (i % 3) * 0.16, t, ['#f2a65a', '#8fd0c0', '#E9724F', '#b9d8e6'][i % 4], cos(t * sp + i * 1.7) > 0 ? 1 : -1); }
  for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1; g.globalAlpha = (1 - q) * 0.8 * (0.4 + 0.6 * calm); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(circ(600, 1105, 40 + q * 210, 14 + q * 74)); } g.restore();
  for (const [x, y, s] of [[90, 1090, 1.2], [800, 742, 0.7], [1000, 716, 0.6]]) { P(g, `M${x - 80 * s} ${y + 34 * s}Q${x - 70 * s} ${y - 40 * s} ${x} ${y - 44 * s}Q${x + 80 * s} ${y - 34 * s} ${x + 84 * s} ${y + 34 * s}Z`, '#b4bfb8', 6); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(new Path2D(`M${x - 50 * s} ${y - 10 * s}Q${x - 20 * s} ${y - 36 * s} ${x + 20 * s} ${y - 32 * s}Q${x - 14 * s} ${y - 20 * s} ${x - 50 * s} ${y - 10 * s}Z`)); }
  for (let i = 0; i < 6; i++) grass(g, 30 + i * 74, 984 - i * 32, 0.7, t, i % 2 ? '#6fb35d' : '#5a9f55', 60 + i);
  // 家長牽著孩子
  const b = sin(t * 1.6) * 2, ht = 0.16 + 0.05 * sin(t * 0.9); person(g, 215, 972 + b * 0.3, 1.18, { skin: '#f0c5a2', top: '#5fb7b0', bottom: null, pants: '#8a7a66', robe: 1, hair: '#5a3b2e', long: 1, headTilt: ht, lean: 0.05, armB: [[-20, 42], [-14, 84]], armF: [[34, 40], [66, 82]] });
  person(g, 372, 968, 0.76, { skin: '#f4cdae', top: '#ffd15e', bottom: null, pants: '#3f7391', robe: 1, hair: '#3a2a26', headTilt: ht + 0.1, lean: 0.12, armB: [[-40, -10], [-74, -30]], armF: [[42, 10], [88, 26 + sin(t * 4) * 5]] });
  pill(ui, k3 < -0.1 && k > 0.35 ? k - 0.35 : -1, '溪邊看小魚', 770, 440, 48, '#0B4F6C'); }
export function modern(ui, { k, t, at: A, dur }) { const { g, W, H } = ui, c1 = A(1) + 0.08, c2 = A(1) - dur(1) * 0.52, sl = (q) => es(q / 0.42);
  const s1 = sl(c1), s2 = sl(c2), lay = (off, fn) => { if (Math.abs(off) >= 1) return; g.save(); g.translate(off * W, 0); g.beginPath(); g.rect(0, 0, W, H); g.clip(); fn(); g.restore(); };
  lay(-s1, () => kitchen(ui, k, t)); lay(1 - s1 - s2 + (s1 < 1 ? 0 : 0), () => park(ui, c1, t)); lay(1 - s2, () => { const z = 1 + 0.05 * es((A(2) + 0.2) / 3); g.translate(560, 980); g.scale(z, z); g.translate(-560, -980); stream(ui, c2, t, A(2)); });
}

/* ========== 咖啡廳光線、平板畫面、窗景 ========== */
export function motes(ui, k) { const { g, W, H } = ui, r = rng(41); g.save(); for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, p = r() * TAU, s = 3 + r() * 6; g.globalAlpha = 0.25 + 0.4 * (0.5 + 0.5 * sin(k * 1.4 + p)); g.fillStyle = '#fff1cf'; g.fill(circ(x + sin(k * 0.5 + p) * 24, y - ((k * 14) % 60) + 30, s)); } g.restore(); }
export function light(ui, k) { const { g, W, H } = ui; g.save(); g.globalCompositeOperation = 'soft-light'; const a = 0.5 + 0.08 * sin(k * 0.8), gr = g.createLinearGradient(W, 0, W * 0.1, H * 0.8); gr.addColorStop(0, `rgba(255,236,190,${a})`); gr.addColorStop(0.55, 'rgba(255,236,190,.08)'); gr.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); }
// 平板畫面放大：網站實際截圖，圈出日期、地點、費用
export function panel(ui, k, k3, d3) { if (k < 0) return; const { g, W, H, imgs } = ui, e = eo(k / 0.5), im = imgs.site; g.save(); g.globalAlpha = 0.62 * e; g.fillStyle = '#062433'; g.fillRect(0, 0, W, 1290); g.restore();
  const z = es((k3 + 0.15) / 0.5), w = 1000, h = w * im.height / im.width, x = W / 2, y = mix(1000, 700, e);
  at(g, x, y, mix(0.62, 1, e), () => { P(g, rr(-w / 2 - 22, -h / 2 - 22, w + 44, h + 44, 40), '#12303d', 8, '#8FE3CF'); g.save(); g.clip(rr(-w / 2, -h / 2, w, h, 20)); const s = mix(1, 1.72, z), fx = mix(900, 1235, z), fy = mix(690, 640, z), q = (w / im.width) * s; g.translate(-fx * q, -fy * q); g.scale(q, q); g.drawImage(im, 0, 0);
    // 標出地圖
    if (z < 0.5 && k > 0.7) { const a = k - 0.7; g.globalAlpha = cl(a * 4) * (1 - z * 2); for (const [cx, cy] of [[524, 304], [410, 503], [337, 845]]) { const u = (t(a) + cx * 0.001) % 1; g.lineWidth = 8; g.strokeStyle = `rgba(143,227,207,${1 - u})`; g.stroke(circ(cx, cy, 40 + u * 46)); } g.globalAlpha = 1; }
    const box = (q0, bx, by, bw, bh) => { if (q0 < 0) return; const u = eo(q0 / 0.3); g.lineWidth = 9; g.strokeStyle = '#FFC857'; g.stroke(rr(bx, by, bw * u, bh, 16)); }; box(k3 - 0.05, 806, 512, 440, 66); box(k3 - d3 * 0.24, 806, 584, 890, 116); box(k3 - d3 * 0.45, 806, 764, 240, 62); g.restore(); });
  const chips = [['什麼時候', 0.05], ['在哪裡', d3 * 0.24], ['要不要費用', d3 * 0.45]]; chips.forEach(([s, d], i) => pill(ui, k3 - d, s, [205, 520, 850][i], 1175, 46, '#FFC857', INK)); if (k3 < 0) pill(ui, k - 0.45, '翠鳥的活動地圖', W / 2, 1175, 50, '#17BEBB', '#06303f'); }
const t = (a) => a * 0.8;
export function endLogo(ui, k) { if (k < 0) return; const { g, W, H, imgs } = ui, im = imgs.logo; at(g, W / 2, 1452, bk(k / 0.35), () => { const w = 880, h = 420; ui.box(-w / 2, -h / 2, w, h, 12, '#FFF8EC'); const s = 560 / im.width; g.drawImage(im, -280, -h / 2 + 30, 560, im.height * s); ui.text('simple-join-river-togather.vercel.app', 0, h / 2 - 48, 44, { align: 'center', max: w - 70 }); }); }
