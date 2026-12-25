// 翠羽姐姐（咖啡廳造型）。頭部用使用者的六張表情圖，說話時換嘴部貼片，眨眼換眼部貼片。
const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const TL = await get('/timeline.json'), ENV = TL && !TL.silent ? await get('/mouth.json') : null;
export const FACES = {
  normal: { eyes: 1 },
  happy: { eyes: 0, open: 1 },
  wink: { eyes: 0 },
  surprised: { eyes: 1, open: 1 },
  pout: { eyes: 1 },
  closed: { eyes: 0 },
};
// 手上拿什麼：cup 捧咖啡、pad 平板、wave 揮手。scenes.js 每格先設好
export const state = { prop: 'cup', k: 0 };
export const pose = (face, prev, since) => ({ face: FACES[face] ? face : 'normal', since });
const speaking = (t) => TL?.scenes.some((s) => s.lines.some((l) => t >= l.start && t < l.start + l.dur));
// 每秒約 8 次換嘴型，太快會閃
function mouth(t) {
  const q = Math.floor(t * 8) / 8; if (!speaking(q)) return 0;
  if (!ENV) return [1, 2, 0, 1, 2, 1, 0, 2][Math.floor(q * 8) % 8];
  let m = 0; for (let i = 0; i < 7; i++) m = Math.max(m, ENV[Math.round(q * 60) + i] || 0); return m > 0.72 ? 2 : m > 0.24 ? 1 : 0;
}
const blink = (t) => { const n = Math.floor(t / 3.3), at = n * 3.3 + 0.9 + ((n * 7919) % 17) / 10, d = t - at; return d > 0 && d < 0.13; };
const HB = [0, 60];
export const head = (g, im, t, p) => {
  const f = FACES[p.face], d = (n) => g.drawImage(im[n + '.webp'], ...HB); d('head-' + p.face);
  if (f.eyes && blink(t)) d('blink');
  const m = mouth(t); if (!f.open && m) { if (m === 2) d('m-open'); else if (p.face !== 'wink') d('m-o'); }
};
export const body = (g, im) => g.drawImage(im['body.webp'], 0, 0);
export const arm = (g, im, t) => {
  if (state.prop !== 'wave') return; const a = im['wave.webp'], k = state.k, up = Math.min(1, Math.max(0, k / 0.5)), e = 1 - Math.pow(1 - up, 3);
  g.save(); g.translate(1232, 1470 + (1 - e) * 420); g.rotate(-0.3 + Math.sin(k * 6.2) * 0.13 * e); g.drawImage(a, -62, -a.height); g.restore();
};
const THUMB = [[40, 474], [58, 450], [110, 436], [140, 414], [172, 402], [194, 408], [186, 434], [158, 464], [128, 492], [60, 500]];
const CUFF = [[-600, 470], [0, 470], [60, 478], [140, 494], [190, 550], [224, 620], [224, 740], [150, 810], [150, 900], [-600, 1200]];
const clip = (g, pts) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x + 880, y + 1080)); g.closePath(); g.clip(); };
export const prop = (g, im, t) => {
  if (state.prop === 'cup') return g.drawImage(im['hands.webp'], 0, 0);
  if (state.prop === 'wave') { g.drawImage(im['cupsolo.webp'], 0, 0); return steam(g, t); }
  const k = state.k, e = 1 - Math.pow(1 - Math.min(1, Math.max(0, k / 0.55)), 3), site = im.site;
  g.save(); g.translate(0, (1 - e) * 700); g.save(); g.translate(1010, 1345); g.rotate(-0.045); const w = 760, h = 583;
  g.shadowColor = 'rgba(11,59,82,.45)'; g.shadowBlur = 30; g.shadowOffsetY = 14; g.fillStyle = '#12303d'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 34); g.fill(); g.shadowColor = 'transparent';
  g.lineWidth = 7; g.strokeStyle = '#0a1c25'; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#8FE3CF'; g.beginPath(); g.roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 27); g.stroke();
  g.beginPath(); g.roundRect(-w / 2 + 24, -h / 2 + 24, w - 48, h - 48, 14); g.clip(); g.drawImage(site, -w / 2 + 24, -h / 2 + 24, w - 48, (w - 48) * site.height / site.width);
  const s = ((k * 0.35) % 2.4) * w - w; const gr = g.createLinearGradient(s, 0, s + 260, 120); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.13)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
  g.drawImage(im['fingersR.webp'], 1322, 1330);
  for (const c of [CUFF, THUMB]) { g.save(); clip(g, c); g.drawImage(im['cupsolo.webp'], 0, 0); g.restore(); }
  g.restore();
};
function steam(g, t) { g.save(); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; g.globalAlpha = Math.sin(k * Math.PI) * 0.4; g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); for (let j = 0; j <= 10; j++) g.lineTo(1130 + i * 50 + Math.sin(j * 0.7 + t * 1.5 + i) * 16, 1400 - k * 130 - j * 9); g.stroke(); } g.restore(); }
// 故事畫面右下的小圓窗：她邊看邊說
export function avatar(g, im, t, face, x, y, r, k) {
  const e = k < 0 ? 0 : k < 0.3 ? 1 + 2.7 * Math.pow(k / 0.3 - 1, 3) + 1.7 * Math.pow(k / 0.3 - 1, 2) : 1; if (e <= 0) return;
  g.save(); g.translate(x, y); g.scale(e, e); g.fillStyle = '#0B3B52'; g.beginPath(); g.arc(0, 0, r + 14, 0, 7); g.fill(); g.fillStyle = '#FFF8EC'; g.beginPath(); g.arc(0, 0, r + 8, 0, 7); g.fill();
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); const gr = g.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, '#CDEFFF'); gr.addColorStop(1, '#8FE3CF'); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r);
  const s = r / 480; g.scale(s, s); g.translate(-565, -690 + Math.sin(t * 1.7) * 6); body(g, im); g.translate(470, 1010); g.rotate(Math.sin(t * 0.8) * 0.02); g.translate(-470, -1010); head(g, im, t, { face }); g.restore();
}
