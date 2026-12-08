# Docker

自架時建議使用 Docker。映像以 `node:26.14-slim` 為基底，伺服器已把所有依賴打包成單一檔案，執行階段不需要 `node_modules`；以內建的 `node` 使用者（uid 1000）執行，並內建健康檢查。

## 建置與執行

```bash
docker build -t sync-board .
docker run -d --name sync-board -p 3000:3000 -v syncboard-data:/data --restart unless-stopped sync-board
```

開啟 `http://伺服器位址:3000`。

要讓 `/version.json` 記錄目前的 commit，建置時傳入（Docker 建置內容不含 `.git`）：

```bash
docker build --build-arg SYNC_BOARD_COMMIT=$(git rev-parse --short HEAD) -t sync-board .
```

## Docker Compose

專案根目錄附有 `compose.yaml`：

```bash
docker compose up -d --build
docker compose logs -f
```

## 房間資料

房間會寫入 `/data/rooms/`，伺服器重新啟動或更新映像後會自動還原。請務必掛載 volume（`-v syncboard-data:/data`），否則刪除容器時房間也會消失。

不需要保存房間時可設定 `PERSIST_ROOMS=false`。

## 環境變數

| 變數                   | 預設      | 說明                                                               |
| ---------------------- | --------- | ------------------------------------------------------------------ |
| `PORT`                 | `3000`    | 監聽的 port；改了記得一起改 `-p`，例如 `-e PORT=8080 -p 8080:8080` |
| `HOST`                 | `0.0.0.0` | 監聽的位址                                                         |
| `LOG_LEVEL`            | `info`    | `debug`、`info`、`warn`、`error`                                   |
| `PERSIST_ROOMS`        | `true`    | 是否把房間寫入 `DATA_DIR`                                          |
| `DATA_DIR`             | `/data`   | 房間資料位置                                                       |
| `ROOM_IDLE_TTL`        | `12h`     | 房間無人連線多久後刪除（可用 `ms`、`s`、`m`、`h`、`d`）            |
| `ROOM_MAX_TTL`         | `7d`      | 房間最長保留時間                                                   |
| `MAX_ROOMS`            | `1000`    | 同時存在的房間上限                                                 |
| `TRUST_PROXY`          | `false`   | 放在反向代理後面時設為 `true`，才能取得使用者真實 IP               |
| `TLS_CERT` / `TLS_KEY` | 無        | 憑證檔路徑，直接提供 HTTPS（見[區網與 HTTPS](./lan)）              |

## 健康檢查

`GET /healthz` 回傳 `{ status, version, uptimeSec, rooms, sockets }`。映像內建 `HEALTHCHECK` 每 30 秒檢查一次，`docker ps` 會顯示 `healthy`。

## 反向代理

放在 Nginx、Caddy 或 Traefik 後面時，需要轉送 WebSocket（`/socket.io/`），並設定 `TRUST_PROXY=true`。在公開網路上使用時建議以反向代理提供 HTTPS，才能安裝成 App 並離線使用。

Caddy（自動申請憑證）：

```
scores.example.com {
  reverse_proxy 127.0.0.1:3000
}
```

Nginx：

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_read_timeout 1h;
}
```

## 更新

```bash
git pull
docker compose up -d --build
```

房間保存在 volume 中，更新後會還原；已開啟的顯示端與控制端會自動重新連線，並提示有新版本可以更新。
