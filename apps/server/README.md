# Rodada server

The API the Rodada app syncs with: accounts, bikes, rides (with their stops and track) and stop photos. Effect + PostgreSQL/PostGIS. The contract is `packages/contracts`.

## Development

From the repository root:

```sh
docker compose up -d                               # PostGIS on 127.0.0.1:5434
cp apps/server/.env.example apps/server/.env
pnpm --filter @rodada/server dev                   # http://localhost:4000
```

Migrations (`src/migrations/`) run on startup, Better Auth's tables included.

## Auth

[Better Auth](https://better-auth.com) (`src/modules/auth/service.ts`) is mounted at `/api/auth/*`: email and password, `bearer()` and `expo()` plugins, `rodada://` as a trusted origin, 180-day sessions. Sign-up and sign-in answer the session token in the `set-auth-token` header; send it back as `Authorization: Bearer <token>`. The API's `Authentication` middleware validates it with `auth.api.getSession` and provides `CurrentUser`. API docs at http://localhost:4000/docs, the OpenAPI spec at `/openapi.json`, and `GET /health` for probes.

```sh
curl -si localhost:4000/api/auth/sign-up/email -H 'content-type: application/json' \
  -d '{"email":"ana@example.com","password":"clave-segura-123","name":"Ana"}'
curl -s localhost:4000/api/rides -H "authorization: Bearer $TOKEN"
```

## Configuration

| Variable                      | Default                        | What                                                                          |
| ----------------------------- | ------------------------------ | ----------------------------------------------------------------------------- |
| `DATABASE_URL`                | (required)                     | PostgreSQL with PostGIS                                                       |
| `HOST` / `PORT`               | `127.0.0.1` / `4000`           | Where to listen                                                               |
| `BETTER_AUTH_SECRET`          | (required)                     | Signs Better Auth sessions (32+ random characters)                            |
| `BETTER_AUTH_URL`             | `http://localhost:4000`        | Public URL of the server                                                      |
| `UPLOADS_DIR`                 | `uploads`                      | Where `PhotoStore` keeps stop photos                                          |
| `WEB_ORIGINS`                 | none                           | Comma-separated origins allowed by CORS                                       |
| `RESEND_API_KEY`              | none                           | Sends password codes by email; without it they are only logged in development |
| `MAIL_FROM`                   | `Rodada <hola@rodada.evuo.cc>` | Sender of those emails                                                        |
| `GRAPHHOPPER_URL`             | none                           | Routing engine; without it planning a route answers `503`                     |
| `PHOTON_URL`                  | none                           | Place search; without it searching answers `503`                              |
| `ROUTING_PLANS_PER_HOUR`      | `60`                           | Routes each rider can plan per hour                                           |
| `ROUTING_SEARCHES_PER_HOUR`   | `300`                          | Places each rider can search per hour                                         |
| `NODE_ENV`                    | `production`                   | Anything else logs every request                                              |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | none                           | Enables OTLP traces, metrics and logs                                         |

## Routing engine

Planning a route needs [GraphHopper](https://github.com/graphhopper/graphhopper) and searching a place needs [Photon](https://github.com/komoot/photon), both self-hosted. Why these two, their licenses and what they cost: [ADR 0005](../../docs/adr/0005-motor-de-rutas-graphhopper.md).

```sh
docker compose -f apps/server/routing/compose.yml up -d --build
curl localhost:8989/health                         # OK once the import ends
```

The first start downloads Colombia and prepares it: about 10 minutes, 4 GB of RAM and 2 GB of disk. Then set `GRAPHHOPPER_URL=http://127.0.0.1:8989` and `PHOTON_URL=http://127.0.0.1:2322`. Both only listen on localhost: never expose them, the server is what enforces accounts and limits.

- Another country: `OSM_EXTRACT_URL` (a [Geofabrik](https://download.geofabrik.de) `.osm.pbf`) and `PHOTON_DUMP_URL` (a [Photon](https://download1.graphhopper.com/public/) `1.0` dump). Bigger extracts need a bigger `GRAPHHOPPER_JAVA_OPTS` and `mem_limit`.
- Fresh map data: `docker compose -f apps/server/routing/compose.yml down -v` and start again. Planning answers `503` meanwhile. Changing `graphhopper/rodada.json` or `config.yml` needs the same.

## Build

```sh
bun run build                                      # single binary in dist/server
docker build -f apps/server/Dockerfile .           # from the repository root
```

## Rules

- Tests are integration tests against the real routes and a real PostgreSQL (`docker compose up -d` first). See [docs/testing.md](../../docs/testing.md).
- Server code follows [docs/effect-services.md](../../docs/effect-services.md), and contract changes [docs/contracts.md](../../docs/contracts.md).
