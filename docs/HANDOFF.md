# 專案交接

- **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**
- **目前版本：`v001 · Beta`**（`version.js` 維持 `const RELEASE = 'v001';`）
- **專案路徑：** `C:\projects\webApp\hearing-hz`
- **預定遠端儲存庫與正式網址：** `https://github.com/peterkuo/hearing-hz` / `https://peterkuo.github.io/hearing-hz/`（**尚未建倉與推送**，依新 App 首發 GH 單線解耦鐵律交由 GH 發布員處理）

## 目標與使用情境
- 9 人陪審團公投榜 #084（健康健身與醫療照護），對標 Mimi Hearing Test / Sonic。
- 80/20 純淨核心：免帳號、零廣告、純前端 Web Audio 20Hz–20kHz 純音掃頻、左右耳獨立聽閾測試（7 頻點 250 Hz–12 kHz）、耳齡區間估算、互動 SVG 簡易聽力圖、紀錄與 JSON 備份。
- 目標裝置：全裝置 RWD（桌面 `1280×800` 雙欄儀表＋手機 `390×844` 單欄大拇指熱區，頂部含 `env(safe-area-inset-top)` 安全留白）。

## 使用者已確認的偏好、專案例外及原因
- 本次為使用者明確授權直接完成實作、驗收、本機 Git 首次提交、填妥 `tools/directory-names.json`（18 語系）、登記 Local `catalog.mjs` 並釋放鎖；**嚴禁**本對話執行 `gh repo create`、空等 `gh-throttle.mjs` 冷卻、推送 GitHub 或修改 `webApps`。
- 首版採 `Beta` 標記（`v001 · Beta`），保留完整 18 語系介面與目錄名稱（`zh-TW`、`en`、`zh-CN`、`ja`、`ko` 精譯；其餘 13 語系已完成核心控件翻譯並於說明段落共用英文備援，轉正式版前可再精修並通過 5 角色黑盒假人驗貨）。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：三模式主介面（掃頻測耳齡、雙耳聽力圖、紀錄備份）、Web Audio 純音與脈衝引擎（含 iOS Safari `webkitAudioContext` 與 `ChannelMergerNode(2)` 聲道路由 fallback、防爆音 ramp、安全音量硬上限 `0.65`）、互動 SVG 聽力圖與 Canvas PNG 圖卡匯出。
- `locales.js`：18 語系介面文字與自動語系偵測（首選不支援回到英文）。
- `site.js`：SW 註冊與手動/自動更新隔離（`canApplyUpdate()` 呼叫 `isAudioBusy()` 保護播音／測驗不被中斷）、GoatCounter 統計（僅 `https://peterkuo.github.io/hearing-hz/`）。
- `version.js` / `versions.js` / `download.js` / `sw.js`：`v001` 版號、歷史版本按需載入、單檔離線下載（`Ctrl+S`/`⌘S`）、雙快取隔離。
- `localStorage` 鍵名：`hearing-hz.language`、`hearing-hz.state.v1`（含結構消毒與損毀容錯 fallback）。

## 單檔離線版產生與驗收、授權和素材來源
- 以 `node tools/prepare-preview.mjs` 產生 `offline.html`（內嵌 CSS/JS/MIT 授權，排除統計與 SW，保留 `webApps/feedback/` 精確前綴白名單連結）。
- `tools/icons.mjs` 原創繪製松綠底紙白同心聲波／正弦波圖示（`180`/`192`/`512` px PNG），無外部圖片與字型 CDN。
- 根目錄 `LICENSE` 為 2026 TaiOne MIT License；詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 開工時已核對 `webApp/AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`docs/TASTE.md`、`languages.md`、`legal.md`（日期：`2026-12-26`）。
- 本專案保留 `.webapp-kit` 基準與 `docs/WEBAPP-RULES.md` 快照。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- Local `catalog.mjs`：本機已登記並刷新（詳見收尾步驟輸出）。
- GitHub 公開 `webApps` 目錄：**待 GH 發布員建倉、推送與 Pages 上線後投遞 `directory-queue` 同步**；`tools/directory-names.json` 18 語系名稱已填妥並通過驗證。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 本機 Git 分支：`main`（已完成首次乾淨提交）。
- 遠端：`origin` 尚未設定（**待 GH 發布員單線建倉與啟用 GitHub Pages `main` 根目錄**）。
- 預定 Pages 網址：`https://peterkuo.github.io/hearing-hz/`

## 統計、搜尋驗證及索引狀態
- GoatCounter：`site.js` 已配置 `https://taione.goatcounter.com/count?p=/hearing-hz/&t=hearing-hz&rnd=...`，本機預覽與離線單檔皆不送出；尚未上線故後台無資料。
- Google Search Console：尚未設定（待上線後視需求配置）。

## 已測項目與結果、實機待測項目
- `node tools/prepare-preview.mjs`：`Preview v001`，`offline.html` 已同步產生。
- `node --test tools/verify.mjs`：**19/19 PASS**（含 18 語系、18 語目錄名稱、`offline.html` 單檔、GoatCounter 隔離、SW 雙快取隔離、無孤兒控件）。
- `node ../webapp-kit/tools/stability-lint.mjs hearing-hz`：**PASS**（0 error, 0 warn）。
- `node ../webapp-kit/tools/stability-smoke.mjs hearing-hz`：**PASS**（5/5 gates）。
- 無頭 Microsoft Edge E2E（暫存腳本已清除）：桌面 `1280×800` 與手機 `390×844` 無水平溢位、零 `console.error` / `pageerror` / 失敗請求、所有可見控件通過中心點 Hit-Test、`zh-TW` / `en` / `de` / `ar` RTL 不爆版、掃頻記錄→重整還原→聽力圖重疊點微偏移可單獨點擊→紀錄表 8 列→損毀 `localStorage` 容錯→`file://` 開啟 `offline.html` 互動全部通過。
- **實機待測**：iPhone/iPad Safari 耳機左右聲道隔離與來電中斷恢復、Android Chrome 加入主畫面圖示名稱與離線啟動、不同藍牙耳機高頻衰減感受。

## 已知限制與下一步
- 本工具為非醫療參考用途；裝置喇叭與不同耳機高頻頻響差異明顯，不代表臨床聽力圖。
- **下一步（交由 GH 發布員）**：建立公開儲存庫 `peterkuo/hearing-hz`、推送 `main`、啟用 GitHub Pages（`main` 根目錄）、驗證線上 `v001` 與 `offline.html`，並投遞 `directory-queue` 收錄至 `webApps`（標記 `Beta`）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T16:48:07.662Z
- **GitHub 儲存庫**：https://github.com/peterkuo/hearing-hz（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/hearing-hz/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs hearing-hz --sync --queue` 投遞至 `webApps` 待合批收錄。
