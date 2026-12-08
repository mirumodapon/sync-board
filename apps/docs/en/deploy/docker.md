# Docker

Docker is the recommended way to self-host. The image is based on `node:26.14-slim`; the server bundles all of its dependencies into one file, so the runtime needs no `node_modules`. It runs as the built-in `node` user (uid 1000) and has a health check.

## Build and run

```bash
docker build -t sync-board .
docker run -d --name sync-board -p 3000:3000 -v syncboard-data:/data --restart unless-stopped sync-board
```

Open `http://SERVER:3000`.

The Docker build context has no `.git`; to record the commit in `/version.json`, pass it in:

```bash
docker build --build-arg SYNC_BOARD_COMMIT=$(git rev-parse --short HEAD) -t sync-board .
```

## Docker Compose

A `compose.yaml` is included at the repository root:

```bash
docker compose up -d --build
docker compose logs -f
```

## Room data

Rooms are written to `/data/rooms/` and restored when the server restarts or the image is updated. Always mount a volume (`-v syncboard-data:/data`), or the rooms disappear with the container.

Set `PERSIST_ROOMS=false` if you do not need rooms to survive a restart.

## Environment variables

| Variable               | Default   | Description                                                                    |
| ---------------------- | --------- | ------------------------------------------------------------------------------ |
| `PORT`                 | `3000`    | Port to listen on; change `-p` too, e.g. `-e PORT=8080 -p 8080:8080`           |
| `HOST`                 | `0.0.0.0` | Address to listen on                                                           |
| `LOG_LEVEL`            | `info`    | `debug`, `info`, `warn`, `error`                                               |
| `PERSIST_ROOMS`        | `true`    | Write rooms to `DATA_DIR`                                                      |
| `DATA_DIR`             | `/data`   | Where rooms are stored                                                         |
| `ROOM_IDLE_TTL`        | `12h`     | Delete a room after this long with nobody connected (`ms`, `s`, `m`, `h`, `d`) |
| `ROOM_MAX_TTL`         | `7d`      | Longest a room is kept                                                         |
| `MAX_ROOMS`            | `1000`    | Maximum rooms at once                                                          |
| `TRUST_PROXY`          | `false`   | Set to `true` behind a reverse proxy to see users' real IPs                    |
| `TLS_CERT` / `TLS_KEY` | none      | Certificate files to serve HTTPS directly (see [LAN & HTTPS](./lan))           |

## Health check

`GET /healthz` returns `{ status, version, uptimeSec, rooms, sockets }`. The image's `HEALTHCHECK` calls it every 30 seconds, so `docker ps` shows `healthy`.

## Reverse proxy

Behind Nginx, Caddy or Traefik, forward WebSockets (`/socket.io/`) and set `TRUST_PROXY=true`. On the public internet, serve HTTPS from the proxy: installing the app and offline use need it.

Caddy (certificates are automatic):

```
scores.example.com {
  reverse_proxy 127.0.0.1:3000
}
```

Nginx:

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

## Updating

```bash
git pull
docker compose up -d --build
```

Rooms live in the volume and are restored after the update; open displays and controllers reconnect by themselves and offer to load the new version.
