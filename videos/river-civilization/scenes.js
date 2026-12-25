// 河流和我們的生活：每場的專屬畫面。插畫在 art.js，角色動作在 rig/face.js
import { state, avatar } from './rig/face.js';
import * as A from './art.js';
const P = await (await fetch('/project.json')).json(), TL = await (await fetch('/timeline.json')).json();
// 目前這句該用的表情（含句中 swap）
function faceNow(id, t) { const i = P.scenes.findIndex((s) => s.id === id), L = P.scenes[i].lines, T = TL.scenes[i].lines; let f = L[0].face; L.forEach((l, n) => { if (t >= T[n].start - 0.12) f = l.face; (l.swap || []).forEach(([a, b]) => { if (t >= T[n].start + a) f = b; }); }); return f; }
const lineDur = (id, n) => TL.scenes.find((s) => s.id === id).lines[n].dur;
const story = (id, draw) => ({
  behind(ui, c) { draw(ui, { ...c, dur: (n) => lineDur(id, n) }); },
  top(ui, { k, t }) { avatar(ui.g, ui.imgs, t, faceNow(id, t), 912, 1212, 108, k - 0.12); },
});
function cover(ui, img, z, dx, dy) { const { g, W, H } = ui, s = Math.max(W / img.width, H / img.height) * z; g.drawImage(img, W / 2 - img.width * s / 2 + dx, H / 2 - img.height * s / 2 + dy, img.width * s, img.height * s); }
export default {
  cafe: {
    behind(ui, { k, len }) { state.prop = 'cup'; state.k = k; const e = ui.ease(k / len); cover(ui, ui.imgs.cafe, ui.mix(1.14, 1.05, e), ui.mix(-26, 0, e), ui.mix(20, 0, e)); A.motes(ui, k); },
    front(ui, { k }) { A.light(ui, k); },
  },
  map: story('map', A.map), egypt: story('egypt', A.egypt), port: story('port', A.port), field: story('field', A.field), modern: story('modern', A.modern),
  site: {
    behind(ui, { k, len }) { state.prop = 'pad'; state.k = k - 0.25; cover(ui, ui.imgs.cafe, 1.06 + 0.05 * ui.ease(k / len), 0, 0); A.motes(ui, k); },
    top(ui, { at }) { A.panel(ui, at(1), at(2), lineDur('site', 2)); },
  },
  end: {
    behind(ui, { k }) { state.prop = 'wave'; state.k = k - 0.15; A.riverWindow(ui, k); },
    top(ui, { at }) { A.endLogo(ui, at(2) - lineDur('end', 2) - 0.45); },
  },
};
