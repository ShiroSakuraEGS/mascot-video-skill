// 貼紙都是程式畫的：白邊＋深色描線，座標以貼紙中心為 0，大小約 300
const INK = '#2a1520';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const fs = (g, c, w = 8) => { g.fillStyle = c; g.fill(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); };
const ART = {
  coffee(g) {
    g.beginPath(); g.moveTo(-72, -80); g.lineTo(72, -80); g.lineTo(54, 128); g.lineTo(-54, 128); g.closePath(); fs(g, '#e9f7fb');
    g.beginPath(); g.moveTo(-66, -38); g.lineTo(66, -38); g.lineTo(50, 122); g.lineTo(-50, 122); g.closePath(); g.fillStyle = '#5a2e1c'; g.fill();
    for (const [x, y, r] of [[-30, -22, 0.3], [22, -30, -0.2], [2, 18, 0.5]]) { g.save(); g.translate(x, y); g.rotate(r); rr(g, -21, -21, 42, 42, 8); g.fillStyle = 'rgba(214,240,250,.8)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
    g.beginPath(); g.moveTo(16, -90); g.lineTo(44, -152); g.lineWidth = 20; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#ff4f97'; g.stroke();
    rr(g, -84, -100, 168, 26, 10); fs(g, '#fff'); rr(g, -46, 50, 92, 46, 6); fs(g, '#ffc4da', 5);
  },
  wing(g) {
    g.save(); g.rotate(-0.35); g.lineCap = 'round';
    g.beginPath(); g.moveTo(-60, 30); g.lineTo(-138, 74); g.lineWidth = 40; g.strokeStyle = INK; g.stroke(); g.lineWidth = 24; g.strokeStyle = '#fff3df'; g.stroke();
    g.beginPath(); g.moveTo(-84, 34); g.bezierCurveTo(-92, -56, -6, -104, 58, -84); g.bezierCurveTo(140, -92, 156, -10, 118, 26); g.bezierCurveTo(100, 84, 10, 100, -34, 78); g.bezierCurveTo(-64, 80, -84, 62, -84, 34); fs(g, '#d9822b');
    g.fillStyle = '#f3b45c'; for (const [x, y, a, b] of [[-10, -36, 48, 17], [74, -44, 34, 14], [30, 14, 26, 10]]) { g.beginPath(); g.ellipse(x, y, a, b, -0.2, 0, 6.29); g.fill(); }
    g.fillStyle = '#a4561a'; for (const [x, y] of [[-46, 12], [-8, 50], [58, 48], [96, -4], [16, -14], [44, -66], [-34, 46]]) { g.beginPath(); g.arc(x, y, 7, 0, 6.29); g.fill(); } g.restore();
  },
  book(g, ui) {
    g.save(); g.rotate(0.08); rr(g, -84, -124, 184, 250, 6); fs(g, '#fff'); rr(g, -98, -130, 184, 250, 6); fs(g, '#23202b'); g.fillStyle = '#8e1f3a'; g.fillRect(-94, -126, 24, 242);
    ['人', '間', '失', '格'].forEach((c, i) => ui.text(c, 8, -66 + i * 50, 46, { color: '#fff', align: 'center' })); ui.text('太宰治', 8, 108, 22, { color: '#ffc4da', align: 'center', weight: 500 }); g.restore();
  },
  target(g) { // 八角形紙靶與計分區
    const oct = (w, h, c) => { g.beginPath(); for (const [x, y] of [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]]) g.lineTo(x, y); g.closePath(); };
    oct(94, 124, 36); fs(g, '#c79a62'); oct(62, 90, 26); g.lineWidth = 4; g.strokeStyle = '#7d5a30'; g.stroke(); rr(g, -30, -56, 60, 104, 4); g.stroke();
    for (const [x, y] of [[-8, -20], [10, -2], [4, 20]]) { g.beginPath(); g.arc(x, y, 9, 0, 6.29); g.fillStyle = INK; g.fill(); }
  },
  tag(g, ui) { // 紋身貼紙：愛心與 OK 繃
    g.beginPath(); g.moveTo(0, 96); g.bezierCurveTo(-150, -6, -92, -126, 0, -56); g.bezierCurveTo(92, -126, 150, -6, 0, 96); fs(g, '#ff4f97');
    g.save(); g.rotate(-0.5); rr(g, -92, -28, 184, 56, 28); fs(g, '#f7cfa8', 7); g.fillStyle = '#e9ae7c'; g.fillRect(-30, -24, 60, 48); g.fillStyle = INK; for (const x of [-12, 12]) for (const y of [-10, 10]) { g.beginPath(); g.arc(x, y, 4, 0, 6.29); g.fill(); } g.restore();
  },
};
const cache = {};
function sticker(ui, k, name, x, y, rot, s = 1, label) {
  if (k < 0) return; const { g } = ui;
  if (!cache[name]) { // 先畫一次，外圍推出白邊
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 420; return c; }, a = mk(), b = mk(), real = ui.g, ag = a.getContext('2d'), bg = b.getContext('2d');
    ag.translate(210, 210); ag.lineJoin = 'round'; if (name === 'book') { const u = { ...ui, text(t, X, Y, z, o) { ag.font = `${o.weight || 700} ${z}px ${ui.SANS}`; ag.textAlign = 'center'; ag.fillStyle = o.color; ag.fillText(t, X, Y); } }; ART.book(ag, u); } else ART[name](ag, ui);
    const w = mk(), wg = w.getContext('2d'); wg.drawImage(a, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, 420, 420);
    for (let i = 0; i < 28; i++) bg.drawImage(w, Math.cos(i / 28 * 6.283) * 15, Math.sin(i / 28 * 6.283) * 15); bg.drawImage(a, 0, 0); cache[name] = b;
  }
  const e = ui.back(k / 0.3), wob = Math.sin(k * 2.2) * 0.035 + Math.exp(-k * 5) * Math.sin(k * 26) * 0.22;
  g.save(); g.translate(x, y); g.rotate(rot + wob); g.scale(e * s, e * s); g.shadowColor = 'rgba(60,10,35,.35)'; g.shadowOffsetY = 12; g.shadowBlur = 16; g.drawImage(cache[name], -210, -210); g.restore();
  if (label && k > 0.15) ui.pop(x, y + 170 * s, ui.back((k - 0.15) / 0.22), () => { g.font = `700 40px ${ui.SANS}`; const w = g.measureText(label).width + 40; g.fillStyle = INK; g.fillRect(x - w / 2, y + 138 * s, w, 60); ui.text(label, x, y + 138 * s + 44, 40, { color: '#fff', align: 'center' }); });
}
const big = (ui, k, rows, y) => rows.forEach(([s, size, c], i) => { const kk = k - i * 0.22; if (kk < 0) return; const { g, W } = ui, yy = y + i * 128; ui.pop(W / 2, yy, ui.back(kk / 0.25), () => { g.save(); g.translate(W / 2, yy); g.rotate(-0.035); g.font = `700 ${size}px ${ui.SANS}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = INK; g.strokeText(s, 0, 0); g.lineWidth = 14; g.strokeStyle = '#fff'; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); }); });
const hearts = (ui, k, n = 9) => { if (k < 0) return; const { g, W } = ui, r = ui.rng(9); for (let i = 0; i < n; i++) { const x = i % 2 ? W * (0.03 + 0.15 * r()) : W * (0.82 + 0.15 * r()), d = r() * 1.6, s = 0.5 + r() * 0.7, kk = (k - d) / 1.8; if (kk < 0 || kk > 1) continue; g.save(); g.globalAlpha = Math.min(1, kk * 6, (1 - kk) * 3); g.translate(x + Math.sin(k * 3 + i) * 18, 1200 - kk * 850); g.scale(s, s); g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-70, -8, -40, -58, 0, -24); g.bezierCurveTo(40, -58, 70, -8, 0, 40); g.fillStyle = '#ff4f97'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke(); g.restore(); } };
let shine; // logo 上掃過的一道光
export default {
  logo: { front(ui, { k }) {
    const { g, W, H, imgs } = ui, i = imgs.logo; g.save(); g.globalAlpha = 0.55 * Math.min(1, k * 5); g.fillStyle = '#fff7fa'; g.fillRect(0, 0, W, H); g.restore();
    ui.burst(k - 0.22, W / 2, H * 0.5, 60);
    if (!shine) { shine = document.createElement('canvas'); shine.width = i.width; shine.height = i.height; }
    const x = shine.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, i.width, i.height); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-atop'; const p = -500 + ui.ease((k - 0.5) / 0.65) * 2900, gr = x.createLinearGradient(0, p, 160, p + 260); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, i.width, i.height);
    const e = ui.back(k / 0.38), s = 0.84 * e * (1 + 0.012 * Math.sin(k * 5)), r = Math.exp(-k * 4.5) * Math.sin(k * 17) * 0.1;
    if (e > 0.01) { g.save(); g.translate(W / 2, H / 2 + Math.sin(k * 3) * 6); g.rotate(r); g.scale(s, s); g.shadowColor = 'rgba(90,20,80,.35)'; g.shadowBlur = 30; g.shadowOffsetY = 16; g.drawImage(shine, -i.width / 2, -i.height / 2); g.restore(); }
  } },
  hook: { front(ui, { k }) { big(ui, k - 0.2, [['先說清楚：', 84, '#2a1520'], ['我不是女生，', 112, '#ff4f97'], ['也不是國中生！', 112, '#ff4f97']], 250); } },
  who: { front(ui, { at }) {
    hearts(ui, at(0));
    const y = 1140, tag = (n, s) => { const k = at(n) - 0.15, end = at(n + 1); if (k > 0 && end < 0) ui.label(k, s, y); };
    tag(1, '香港男生'); tag(2, '科技管理碩士生'); tag(3, '168 公分・永遠 18 歲');
  } },
  facts: { front(ui, { at }) {
    sticker(ui, at(0) - 2.1, 'tag', 175, 330, -0.12, 0.9, '紋身貼紙');
    sticker(ui, at(1) - 0.5, 'coffee', 905, 340, 0.12, 0.95, '雙倍濃縮');
    sticker(ui, at(2) - 0.4, 'wing', 165, 1080, -0.1, 0.85, '炸雞翅');
    sticker(ui, at(2) - 1.1, 'book', 925, 1070, 0.1, 0.85);
    sticker(ui, at(3) - 1.2, 'target', 540, 1130, -0.05, 0.8, 'IPSC');
  } },
  tease: { front(ui, { at }) { hearts(ui, at(4), 12); }, behind(ui, { at }) { const k = at(2); if (k > 0 && k < 1.3) { const { g, W, H } = ui; g.save(); g.translate(W / 2, H * 0.42); g.globalAlpha = Math.min(1, (1.3 - k) * 4); g.fillStyle = '#ff4f97'; const r = ui.rng(3 + Math.floor(k * 12)); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283 + r() * 0.1, d = 560 + r() * 160; g.beginPath(); g.moveTo(Math.cos(a) * d, Math.sin(a) * d); g.lineTo(Math.cos(a - 0.03) * 1500, Math.sin(a - 0.03) * 1500); g.lineTo(Math.cos(a + 0.03) * 1500, Math.sin(a + 0.03) * 1500); g.fill(); } g.restore(); } } },
  end: { front(ui, { at }) { hearts(ui, at(3), 14); }, top(ui, { at }) { ui.endcard(at(3) + 0.1, { kicker: 'FOLLOW ME', title: '你第一眼以為我幾歲？', sub: '留言告訴我，不准猜太老喔！', url: 'https://www.instagram.com/_u/little.sakura.zai', urlText: '追蹤 @little.sakura.zai' }); } },
};
