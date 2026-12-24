// 每場戲的專屬畫面。鍵名是 project.json 裡的 scene id；沒有專屬畫面的場景不用寫。
// behind：角色後面　front：角色前面、對話框後面　top：最上層
// k＝這場開始後的秒數；at(n)＝第 n 句開始後的秒數；map(x,y)＝角色圖座標換成畫面座標
// 貼紙：以 (0,0) 為中心，畫在約 300×300 內
const star = (g) => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 55 : 125, a = (i / 10) * 6.283 - 1.571; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = '#ffd34d'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#2a1520'; g.stroke(); };
export default {
  logo: { front(ui, { k }) { ui.logo(k, 'logo'); } },
  hook: { front(ui, { k }) { ui.big(k - 0.2, [['開場大字', 84, ui.C.ink], ['最想說的話！', 112]]); } },
  point: { front(ui, { at }) { ui.hearts(at(0)); ui.sticker(at(1) - 0.3, 'star', star, 175, 330, { rot: -0.12, size: 0.9, label: '重點' }); } },
  end: { front(ui, { at }) { ui.hearts(at(0), 14); }, top(ui, { at }) { ui.endcard(at(0) + 0.1, { kicker: 'FOLLOW ME', title: '片尾問觀眾一句話？', sub: '留言告訴我', url: 'https://www.instagram.com/_u/little.sakura.zai', urlText: '追蹤 @little.sakura.zai' }); } },
};
