# syntax=docker/dockerfile:1.7
ARG NODE_VERSION=26.14

# ---------- base ----------
FROM node:${NODE_VERSION}-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0
# Node.js 25+ no longer ships corepack: install it from npm, then let it fetch the pinned pnpm.
RUN npm install -g corepack@latest && corepack enable
WORKDIR /app

# ---------- build ----------
FROM base AS build
# Dependencies first, so the layer is reused while the lockfile is unchanged
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN corepack install
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch --frozen-lockfile
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --offline
# The context has no .git: pass the commit with --build-arg SYNC_BOARD_COMMIT=$(git rev-parse --short HEAD)
ARG SYNC_BOARD_COMMIT=unknown
RUN SYNC_BOARD_COMMIT=${SYNC_BOARD_COMMIT} pnpm run build

# ---------- runtime ----------
FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    DATA_DIR=/data
WORKDIR /app
# The server bundles all of its dependencies: no node_modules needed
COPY --from=build --chown=node:node /app/dist ./dist
RUN mkdir -p /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 3000
# HTTPS when TLS_CERT is set (the certificate is for a host name, so it is not verified here)
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node", "-e", "const s=process.env.TLS_CERT?'https':'http';require(s).get(s+'://127.0.0.1:'+(process.env.PORT||3000)+'/healthz',{rejectUnauthorized:false},r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"]
CMD ["node", "dist/server/index.js"]
