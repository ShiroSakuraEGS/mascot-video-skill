# 角色短影片 skill

讓 Muse、Grok、Claude 等 AI 助手用同一套角色、聲音和程式，做出品質一致的白櫻仔短影片。

![合格範例](videos/self-intro/preview/sheet.jpg)

## 第一次設定

1. 到這個 repo 的 Settings → Secrets and variables → Actions → New repository secret。
2. Name 填 `FISH_API_KEY`，Secret 貼上你的 Fish Audio 金鑰。

金鑰只放在這裡，不要貼給任何 AI。

## 請 AI 做影片

先讓 Muse 或 Grok 能讀寫這個 repo（連接 GitHub，或在 repo 資料夾裡開 Muse Code、Grok Build），再貼這段：

> 讀這個 repo 的 AGENTS.md，照裡面的流程幫我做一支白櫻仔影片。
> 主題：＿＿　給誰看：＿＿　看完要做什麼：＿＿　長度：約 30 秒
> 先給我看腳本，我同意後再配音和算圖。交付前照 quality.md 逐條檢查。

背景音樂放在 `videos/<代號>/music.mp3`。

## 成品在哪裡

- 預覽：`videos/<代號>/preview/sheet.jpg` 與 `report.txt`
- 影片：右側的 Releases。`.mp4` 上傳社群用，`-small.mp4` 傳 LINE 用

也可以自己到 Actions → 算影片 → Run workflow，填代號並選 preview 或 final。

## 內容

| 位置 | 內容 |
|---|---|
| `AGENTS.md` | AI 助手的入口 |
| `.agents/skills/mascot-video/` | skill 本體：流程、元件、品質標準、角色、程式 |
| `videos/self-intro/` | 完整範例，白櫻仔自我介紹 |

角色圖、logo 和音樂的權利屬於白櫻仔的創作者。
