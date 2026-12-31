# Taiwanify｜台灣繁體中文智慧轉換

將網頁上的簡體中文轉為台灣繁體及慣用詞。適合閱讀中文技術資料、論壇與影音網站。

[English summary](#english-summary) · [授權與來源](#授權與來源)

## 安裝

先安裝 Tampermonkey。請停用舊版「台灣繁體中文智慧轉換」腳本，避免兩支腳本重複修改網頁。

- [線上安裝版](https://raw.githubusercontent.com/hitenlxy/Taiwanify/main/Taiwanify.user.js)：安裝時由 Tampermonkey 取得固定版本的 OpenCC JavaScript 引擎，並以 SHA-256 驗證檔案。
- [獨立安裝版 v2.3.0](https://github.com/hitenlxy/Taiwanify/releases/download/v2.3.0/Taiwanify-2.3.0.user.js)：發布完成後可直接安裝。完整引擎與授權聲明已內嵌，不需要從 CDN 取得引擎；也可依下方方式自行建置。

## 使用方式

平常保持自動轉換。點開 Tampermonkey 選單，即可選擇以下功能。

| 功能 | 行為 |
|---|---|
| 自動轉換 | 逐段檢查是否含簡體特徵，保護沒有簡體證據的既有繁體片段 |
| 強制轉換 | 針對本站的漢字片段套用繁化與用語轉換 |
| 停用本站 | 儲存本站設定並重新整理以還原網站原文 |
| 本頁強制轉換 | 只在本次載入期間強制轉換，重新整理即恢復本站設定 |
| 診斷 | 顯示目前模式、累計修改次數、引擎與測試結果 |

按 Ctrl+F8 循環切換自動、強制、停用三種模式。網站的表單及程式碼區域受到保護。

## 特點與限制

- 支援標題、可見文字、常用提示屬性，以及網頁新增或更新的內容。
- 以有限批次處理 DOM，避免大量內容同時改寫。
- 網頁內容不會傳送至翻譯服務，無廣告或遙測。僅儲存本站模式。線上版安裝及更新外部資源時仍會連線至指定 CDN。
- 僅在 HTTP(S) 頂層文件執行，不支援 iframe、Shadow DOM、圖片文字、Canvas、影片內嵌字幕等非一般 DOM 內容。
- 無法保證所有繁簡混排、專有名詞或日文漢字的判斷正確。跨元素分割的詞組可能無法完整匹配，表單選項與編輯器內容刻意保留原樣。
- 尚未以 v2.3.0 在 Windows Chrome/Tampermonkey 與公開網站進行完整實機驗收。自動化測試使用 Node.js 與 jsdom；最新結果以 [GitHub Actions](https://github.com/hitenlxy/Taiwanify/actions) 為準。

## 本機開發

需求：Node.js 22 或更新版本、npm。

```bash
npm ci
npm run build
npm test
```

建置後的獨立安裝版位於 `dist/Taiwanify-2.3.0.user.js`。建置會驗證引擎位元組的 SHA-256，並將上游授權聲明納入產物。

## 授權與來源

Taiwanify 自行撰寫的腳本程式採用 [MIT](LICENSE)。本版本依功能需求重新實作網頁處理邏輯，不納入舊版腳本的原字表、詞庫或引用的 hoothin 程式碼。

轉換引擎及資料來源另有獨立授權，並未改為 MIT。

- [opencc-js 1.4.2](https://www.npmjs.com/package/opencc-js/v/1.4.2)，MIT，原始聲明見 [licenses/opencc-js-MIT.txt](licenses/opencc-js-MIT.txt)。
- [opencc-data](https://github.com/nk2028/opencc-data) 生成之字典資料，Apache-2.0，詳見 [第三方聲明](licenses/opencc-js-THIRD_PARTY_LICENSES.md) 與 [Apache-2.0](licenses/opencc-data-Apache-2.0.txt)。
- [OpenCC](https://github.com/BYVoid/OpenCC) 為上游轉換專案與詞庫來源。

本專案與相關網站或上游專案無官方隸屬關係。權利人如發現授權或歸屬問題，歡迎透過 Issues 提報。

## English summary

Taiwanify is a userscript that converts Simplified Chinese text to Taiwan Traditional Chinese using a pinned OpenCC JavaScript engine. It supports dynamic DOM updates, per-site modes, and protects editable fields and code blocks. The original wrapper code is MIT-licensed, while the bundled engine and dictionary retain their respective licenses.

**Install:** Install Tampermonkey, disable any previous version of the script, then use the [standalone release](https://github.com/hitenlxy/Taiwanify/releases/download/v2.3.0/Taiwanify-2.3.0.user.js) or the [CDN-backed source script](https://raw.githubusercontent.com/hitenlxy/Taiwanify/main/Taiwanify.user.js). The standalone release does not require fetching the conversion engine from a CDN. Use the Tampermonkey menu or Ctrl+F8 to cycle modes. Browser smoke testing is not yet complete; see [Actions](https://github.com/hitenlxy/Taiwanify/actions) for automated test results.

**Build:** Node.js 22 or newer; run `npm ci --ignore-scripts`, `npm run build`, and `npm test`. The build verifies the engine digest and upstream notices. See [LICENSE](LICENSE) and [third-party notices](licenses/opencc-js-THIRD_PARTY_LICENSES.md) for license details.
