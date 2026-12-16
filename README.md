# 聖誕市集的明太子之戀

手機直式的戀愛視覺小說（二選一），純前端，不需要建置。

**線上遊玩：** https://claude1126111-dev.github.io/mentaiko-game/

## 本機執行

```
python -m http.server 8765 --bind 127.0.0.1
```
打開 http://127.0.0.1:8765/ 。網址加 `?debug=1` 會顯示章節跳轉、全部選 A／B、好感度設定等除錯工具。

## 檔案

| 檔案 | 說明 |
| --- | --- |
| `index.html`、`style.css`、`game.js` | 遊戲本體 |
| `story.js` | 劇本資料，由 `story/script.md` 產生，**不要手動編輯** |
| `story/script.md` | 唯一的劇本來源 |
| `tools/parse_script.py` | 改完劇本後執行：`python tools/parse_script.py` |
| `tools/prepare_assets.py` | 從 `assets/src/` 的原始圖切立繪、去背（原始圖不在 repo 裡） |
| `tools/audio_manifest.py` | 放了 BGM mp3 之後執行，更新 `assets/audio/index.json` |
| `tools/stamp_version.py` | 推上 GitHub 前執行，更新版本號，讓手機一定載入新版 |
| `tools/screenshots.py` | 用無頭 Edge 自動玩完並截圖、檢查 console 錯誤 |

BGM：沒有 mp3 時會用 WebAudio 即時合成六首原創配樂，詳見 `assets/audio/README.txt`。
