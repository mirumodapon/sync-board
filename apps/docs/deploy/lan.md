# 區網（LAN）與 HTTPS

在沒有網際網路的場館，只要一台電腦執行 Sync Board，其他裝置連上**同一個 Wi-Fi** 即可使用。

## 啟動

```bash
pnpm build
pnpm start
```

啟動時終端機會列出區網網址，例如 `http://192.168.1.20:3000/`；在手機與電視上開啟這個網址即可。

## 為什麼需要 HTTPS

用 `http://` 加 IP 開啟時，瀏覽器會停用部分功能：

| 功能                        | HTTP（IP）               | HTTPS 或 localhost |
| --------------------------- | ------------------------ | ------------------ |
| 計分、計時、配對            | ✓                        | ✓                  |
| 安裝成 App、離線開啟（PWA） | ✗                        | ✓                  |
| 防止螢幕休眠                | ✗                        | ✓                  |
| 單機模式多個視窗互相接手    | 有限                     | ✓                  |
| 一鍵複製連結                | 改為顯示文字讓你手動複製 | ✓                  |

一般比賽用 HTTP 即可；需要上述功能時，用 mkcert 建立區網憑證。

## 用 mkcert 建立憑證

1. 安裝 [mkcert](https://github.com/FiloSottile/mkcert)，並建立本機憑證機構：

   ```bash
   mkcert -install
   ```

2. 為伺服器的區網 IP 建立憑證（IP 換成終端機列出的位址）：

   ```bash
   mkcert -cert-file certs/lan.pem -key-file certs/lan-key.pem 192.168.1.20 localhost
   ```

3. 以 HTTPS 啟動：

   ```bash
   TLS_CERT=certs/lan.pem TLS_KEY=certs/lan-key.pem pnpm start
   ```

4. 讓其他裝置信任這個憑證機構：執行 `mkcert -CAROOT` 找到 `rootCA.pem`，傳到手機或平板安裝並信任（iOS 需在「設定 → 一般 → 關於本機 → 憑證信任設定」開啟）。

::: warning
`rootCA-key.pem` 能簽發任何網站的憑證，絕對不要複製到其他裝置或分享出去。
:::

## 常用環境變數

| 變數            | 預設      | 說明                            |
| --------------- | --------- | ------------------------------- |
| `PORT`          | `3000`    | 連接埠                          |
| `HOST`          | `0.0.0.0` | 監聽位址                        |
| `TLS_CERT`      | —         | 憑證檔（PEM），設定後啟用 HTTPS |
| `TLS_KEY`       | —         | 私鑰檔（PEM）                   |
| `PERSIST_ROOMS` | `true`    | 伺服器重啟後保留房間            |
| `DATA_DIR`      | `data`    | 房間資料存放位置                |
