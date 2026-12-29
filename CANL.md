# canl 分支：圖片讀本機圖庫

`main` 只跟原作者 atuizz/posewear 同步，我們的改動都在 `canl` 分支。圖片不進這個 repo。

## 開起來

1. 在 repo 根目錄放一個 `library.local.json`（不進版控，每台電腦各寫各的）：

   ```json
   { "library": "D:/某處/參考圖庫" }
   ```

2. `npm start`，開 http://127.0.0.1:8787/ 。終端機會印出每一類讀到幾張。

從原站存的圖放圖庫的 `原圖補件`（`服裝`、`人像`、`動漫服裝`、`表情`），檔名照下載下來的就好，存完重新整理網頁就看得到。

看圖時先找本機圖庫，找不到的才連原本的網站。12 份目錄每次連得到網站就存一份在圖庫的 `_網頁目錄快取`，連不到時改讀存檔。

| 環境變數 | 用途 |
|---|---|
| `POSEWEAR_LIBRARY` | 臨時指定圖庫位置；填 `off` 就跟原版一樣全部連網站 |
| `POSEWEAR_OFFLINE=1` | 完全不連外，缺的圖顯示不出來，用來檢查圖庫齊不齊 |

## 改了哪裡

- `scripts/local-library.mjs`：把 posewear 的圖片路徑對到圖庫裡的檔
- `scripts/preview.mjs`：先找本機圖庫，再連網站
- `tests/local-library-regressions.mjs`：編號與角度的對照規則

`src/` 的畫面程式沒有動。跟原作者同步：`git fetch upstream`，`main` 快轉到 `upstream/main`，再把 `canl` rebase 到 `main`。
