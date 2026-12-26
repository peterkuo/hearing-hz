# hearing-hz 專案規則

此為獨立的 GitHub Pages 靜態 Web App（**聽力頻率與耳齡測試 Hearing Hz Test**，Top 100 #084）。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案使用繁體中文進行 AI 協作與交接，公開網頁與英文 README 預設英文並支援全 18 語系。

## 核心架構與交付重點

- **版號與試作標記**：`version.js` 維持標準 `const RELEASE = 'v001';` 以相容 `sw.js`、`prepare-preview.mjs` 與 `verify.mjs`；畫面頁首與歷史面板目前版本低調顯示 `v001 · Beta`。
- **純前端零上傳紅線**：100% Web Audio 即時合成（`AudioContext` + `webkitAudioContext` fallback + `StereoPannerNode` / `ChannelMergerNode(2)` 左右耳獨立路由 + 防爆音 ramp）；無後端、免帳號、零廣告、零外部 CDN、無大型 AI 模型或 FFmpeg.wasm。
- **安全音量與非醫療聲明**：UI 音量曲線映射硬上限 `MAX_SAFE_GAIN = 0.65`；預設舒適低音量 `25%`；頁首與說明頁清楚標示僅供參考、非醫療診斷器材。
- **離開自動靜音**：`visibilitychange`、`pagehide` 及打開說明對話框時立即停止掃頻、純音與脈衝。
- **開箱體驗與備份**：初次開啟載入明確標記「範例參考」的模擬資料，支援一鍵清除／重載範例、一鍵複製結果摘要（R053 測驗結果型放主頁結果卡）、Canvas 匯出 PNG 圖卡，以及一鍵 JSON 備份／還原（含格式驗證與損毀 `localStorage` 容錯）。
- **離線與統計**：保留 `sw.js` 雙快取隔離（瀏覽器自動更新 vs 主畫面手動更新）、`offline.html` 固定單檔與 `history/index.json`；GoatCounter 僅於 `https://peterkuo.github.io/hearing-hz/` 連線時統計 `/hearing-hz/`。
- **GH 單線解耦**：首發階段僅完成本機驗收、乾淨本機 `git commit`、登記 Local `catalog.mjs` 與釋放鎖，GitHub 建倉與 Pages 發布交由常駐窗口「GH 發布員」單線執行。

## 常用指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
