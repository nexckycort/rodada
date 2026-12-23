# syntax=docker/dockerfile:1

# Build from the repository root: docker build -f apps/server/Dockerfile .

FROM ghcr.io/pnpm/pnpm:12.21.0 AS install

WORKDIR /repo
COPY pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/pnpm-lock.yaml apps/server/
COPY packages/contracts packages/contracts
COPY packages/core packages/core
RUN cd apps/server && pnpm install --frozen-lockfile --ignore-scripts

FROM oven/bun:1 AS build

WORKDIR /repo
COPY tsconfig.base.json ./
COPY apps/server apps/server
COPY packages/contracts packages/contracts
COPY packages/core packages/core
COPY --from=install /repo/apps/server/node_modules apps/server/node_modules
RUN cd apps/server && bun run build

FROM debian:trixie-slim

# The RUNT captcha is solved with OCR in the server, so the image needs tesseract.
RUN apt-get update \
 && apt-get install -y --no-install-recommends tesseract-ocr \
 && rm -rf /var/lib/apt/lists/*

# The Debian traineddata reads this captcha poorly; ship the high accuracy model instead.
COPY apps/server/assets/eng.traineddata.gz /tmp/eng.traineddata.gz
RUN gunzip -c /tmp/eng.traineddata.gz > /usr/share/tesseract-ocr/5/tessdata/eng.traineddata \
 && rm /tmp/eng.traineddata.gz

RUN useradd --system --uid 65532 --create-home --home-dir /home/app app \
  && mkdir -p /data/uploads \
  && chown app:app /data/uploads

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4000 \
    UPLOADS_DIR=/data/uploads

WORKDIR /app
COPY --from=build /repo/apps/server/dist/server ./server
USER app

EXPOSE 4000
VOLUME /data/uploads

CMD ["./server"]
