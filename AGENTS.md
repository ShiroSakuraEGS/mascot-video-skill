# 給 AI 助手（Muse、Grok、Claude、Codex 等）

這個 repo 用來把任何角色做成會說話的短影片。**角色和內容由使用者指定，沒說就先問**，不要預設用範例的角色，也不要沿用範例的台詞。做影片前先完整讀 `.agents/skills/mascot-video/SKILL.md`，再讀它要求的 `references/scenes.md` 和 `references/quality.md`。

請用這裡的程式算圖，不要改用 AI 影片生成。生成影片的臉每次都不一樣，這個做法才能讓角色長相、聲音和品質固定。

## 選一條路

**A. 你能執行指令，而且有 ffmpeg、Node 18+、Python（numpy）、Chrome：**

```bash
S=.agents/skills/mascot-video/scripts
python $S/make.py doctor
python $S/make.py new videos/my-video --image 角色.png --name 角色名 --eyes 512,430 --chin 560
#   或用內附角色：--rig 代號（python $S/make.py rigs 會列出）
# 改 videos/my-video/project.json 和 scenes.js
python $S/make.py preview videos/my-video   # 修到沒有 ✗，並逐張看 sheet.jpg
python $S/make.py final videos/my-video     # out/my-video.mp4
```

**B. 你只能讀寫 GitHub 檔案，或環境缺少工具：** 讓 GitHub Actions 算。

1. 開一個分支，新增 `videos/my-video/project.json` 和 `videos/my-video/scenes.js`。內容從 `.agents/skills/mascot-video/assets/template/` 的同名檔改。`engine.js`、`page.html`、`qr.js` 不用放，雲端會補上。角色二選一：內附角色在 `project.json` 填 `"rig": "代號"`；新角色把去背圖放進 `videos/my-video/`，並在 `project.json` 加 `"character": { "image": "char.png", "name": "角色名", "eyes": [512, 430], "chin": 560 }`，座標是圖上的像素：兩眼中間、下巴。圖檔你傳不上去的話，請使用者自己上傳。
2. 推上去後約 3 分鐘，雲端會把 `videos/my-video/preview/sheet.jpg` 和 `preview/report.txt` 存回同一個分支。
3. 讀 report 修掉每個 ✗，打開 sheet.jpg 逐張對照 `quality.md`，改檔案再推。重複到合格。
4. 合格後，再推一個 commit，訊息包含 `[final]`。1 分鐘的影片約 6–10 分鐘後，成品會出現在 Releases，標籤是 `my-video-編號`。

看不到圖片的話，要老實告訴使用者你沒辦法檢查畫面，請使用者看 sheet.jpg。

## 規則

- 資料夾代號只用小寫英文、數字、連字號。
- 一般只改 `videos/<代號>/` 裡的檔案。不要改 `videos/self-intro/`，那是合格範例。
- 絕對不要把 API 金鑰寫進檔案、commit 或對話。本機放 `~/.fish-audio-key`，雲端放 repo secret `FISH_API_KEY`。
- 腳本先給使用者看過再配音。發布到社群前要有使用者同意。
