# project.json 與 scenes.js

## 目錄
1. project.json 欄位　2. 場景欄位　3. scenes.js 寫法　4. 現成元件　5. 自己畫的規則

## 1. project.json 欄位

| 欄位 | 說明 |
|---|---|
| `rig` | 內附角色的代號，`make.py rigs` 會列出。自己放 `rig/` 資料夾時留空 |
| `character` | 只有一張圖的新角色：`{ image, name, eyes: [x, y], chin: y }`，第一次執行時自動建立 `rig/`。用 `make.py new --image` 時不用填 |
| `speaker` | 對話框上的名字 |
| `width` `height` `fps` | 直式 1080×1920；橫式 1920×1080 時角色自動靠右、文字在左 |
| `scenery` | true 時顯示角色圖附的背景與外框。橫式不支援 |
| `background` | 背景圖檔名，放在專案內；沒有就用漸層 |
| `images` | `{ "名稱": "檔名" }`，給 `ui.photo` 用 |
| `theme.colors` | `ink` 深色與外框、`panel` 卡片底、`muted` 次要字、`soft` 深底上的字、`accent`／`accent2` 錯位邊框與特效、`particle`、`pattern` |
| `theme.background` | 漸層顏色，由上到下 |
| `theme.pattern` | `dots` `grid` `none` |
| `theme.particles` | `snow` `petals` `bubbles` `stars` `none` |
| `theme.transition` | `glitch` `fade` `none` |
| `theme.font` `fontCss` | 換字型兩個都要改；字型要有中文 500 和 700 字重 |
| `voice` | Fish Audio 的聲音 `id`、`model`、`speed`，另有 `tempo`、`pause`。內附角色會自動填；新角色由使用者選，`model` 可用 `s3-pro-free`。免費模型名稱會變，出現 402 時看錯誤訊息建議的名稱 |
| `music` | `file`、`end` 或 `start`、`gain` |

`muted` 是放在 `panel` 上的字，兩者對比要夠。

沒填的 `speaker`、`voice`、`theme`、`background` 會在執行時從角色的 `character.json` 補上；角色也沒有就用中性配色。

## 2. 場景欄位

| 欄位 | 說明 |
|---|---|
| `id` | 對應 scenes.js 的鍵 |
| `view` 或 `from`／`to` | 鏡位名稱（`face` `bust` `list` `full` `end`）或 `[x, y, 倍率]`，座標是角色圖上的位置 |
| `move` | 幾秒內移完；不填就在整場慢慢移 |
| `lines` | `id`、`face`、`text`（每行一個字串；有片尾卡時省略）、`say`、`gap`（句後停頓，預設 0.3）、`recorded`、`swap`（句中換表情，`[[秒, "表情"]]`）、`mute`（只出字幕不配音，填秒數）、`speaker` 加 `other: true`（另一個人說話：深色框、名牌在右） |
| `hold` | 最後一句後多停幾秒，片尾建議 2 以上 |
| `min` | 這場最少幾秒，動畫比台詞長時用 |
| `hop` | 第幾秒讓角色手上的東西跳一下 |
| `character` | false 時不畫角色 |
| `dialogY` | 對話框上緣位置，0–1 |
| `sfx` | `[["pop", 1.2]]`，秒數從這場開始算。`pop` `drop` `jingle` `done` `wonder` `whoosh`；換場的 whoosh 會自動加 |

表情：`face` 能填什麼看角色的 `rig/CHARACTER.md`。只有一張圖的角色不用填。

## 3. scenes.js 寫法

```js
export default {
  sceneId: {
    behind(ui, ctx) {},  // 角色後面
    front(ui, ctx) {},   // 角色前面、對話框後面
    top(ui, ctx) {},     // 最上層
  },
};
```

`ctx.k` 是這場開始後的秒數。`ctx.at(n)` 是第 n 句（從 0 起算）開始後的秒數，**元件優先用它**，改台詞後才會自動對上。`ctx.map(x, y)` 把角色圖座標換成畫面座標，只在 `front`／`top` 可用。

## 4. 現成元件

第一個參數 `k` 小於 0 時不會畫，所以延遲出現就寫 `at(0) - 0.6`。

| 元件 | 用途 |
|---|---|
| `ui.logo(k, 名稱)` | 開場 logo：彈出、爆開、閃光。通常直接加一場 `{ "id": "logo", "logo": "圖片名稱", "character": false, "hold": 1.5, "lines": [] }`，圖片放 `images` |
| `ui.big(k, [[字, 字級, 顏色?], …], y?)` | 開場大字，一行一行彈出，字級 84–112，最多 3 行 |
| `ui.hearts(k, 數量?)` | 愛心從臉的兩側冒出 |
| `ui.sticker(k, id, draw, x, y, { rot, size, label })` | 貼紙，自動加白邊和晃動。`draw(g)` 以 (0,0) 為中心畫在約 300×300 內。直式不擋臉的位置：左上 `175, 330`、右上 `905, 340`、左中 `165, 1080`、右中 `925, 1070`。咖啡、雞翅、書、靶紙的畫法見 `videos/self-intro/scenes.js` |
| `ui.label(k, 字, y?)` | 一條深色重點標籤 |
| `ui.list(k, [項目], y?, 間隔秒數)` | 逐項跳出的清單。直式搭配 `view: "list"`、`dialogY: 0.72`，最多 3 項，不然會擋臉 |
| `ui.photo(k, 名稱, 中心x, 中心y, 最大寬, 最大高, 旋轉)` | 裝框圖片，不裁切。會蓋住角色，通常搭配 `character: false` |
| `ui.tap(k, x, y)` | 手指點擊，示範操作時用 |
| `ui.sprite(列, x, y, 格子大小, [顏色])` | 像素圖示，`.` 透明、`1` 第一色 |
| `ui.burst(k, x?, y?)`、`ui.confetti(k)` | 爆開、落下的彩色方塊 |
| `ui.qr(網址, x, y, 大小)` | QR，已含白邊。直式建議 280 以上 |
| `ui.endcard(k, { kicker, title, sub, url, urlText, sign })` | 片尾卡，`url` 會帶 QR，`urlText` 可改成顯示帳號名；那場用 `"view": "end"`，臉會在卡片上方；沒有 QR 的卡很矮，用 `full` 就好；`kicker` 用像素字型，只能放英文數字 |
| `ui.box`、`ui.text`、`ui.pop` | 自己組卡片。`ui.text` 給 `max` 會自動縮字 |

## 5. 自己畫的規則

`ui.g` 是 canvas 2D，另有 `ui.W` `ui.H` `ui.C`（顏色）`ui.U`（尺寸單位，1080 寬時是 1）`ui.ease` `ui.easeOut` `ui.back` `ui.mix` `ui.clamp` `ui.rng(種子)`。

- 位置只能由 `k` 算出來。全片是好幾個瀏覽器分段算的，用 `Math.random`、`Date` 或累加變數會在接縫跳動。要隨機就在函式裡用 `ui.rng(固定數字)`。
- 改了 `g` 的狀態就用 `g.save()`／`g.restore()` 包起來。

例：畫面底部的像素水面

```js
front(ui, { t }) {
  const { g, W, H, C } = ui, q = 18; g.save();
  for (let x = 0; x < W; x += q) {
    const top = H * 0.9 + Math.round(Math.sin(x * 0.009 - t * 1.9) * 1.5) * q;
    g.fillStyle = C.accent2; g.fillRect(x, top, q + 1, H - top);
    g.fillStyle = '#fff'; g.fillRect(x, top, q + 1, q);
  }
  g.restore();
}
```
