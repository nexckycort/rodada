<img src="assets/icon.svg" width="64" height="64" alt="">

# Rodada

App gratuita tipo Strava para motos, pensada para Latinoamérica. Graba cada rodada aunque no haya señal, detecta las paradas solas (gasolina, OXXO, desayuno) para que les agregues foto, lugar y gastos, y lleva la cuenta de tu moto.

- **Local-first:** todo se graba en el celular (SQLite); el GPS no necesita datos.
- **Auto-pausa y paradas** estilo Strava; huecos de GPS dibujados punteados.
- **Mapas sin costo:** Apple Maps en iOS, MapLibre + OpenFreeMap en Android.
- **Backend propio:** Bun + Effect v4 + PostgreSQL/PostGIS.

## Monorepo

```
apps/mobile          App Expo SDK 58 (expo-router, zustand, TanStack Query, expo-sqlite, expo-location)
apps/server          API en Bun + Effect v4 (HttpApi, @effect/sql-pg)
packages/core        Algoritmos GPS puros: auto-pausa, paradas, estadísticas, altitud, gaps, GPX
packages/contracts   HttpApi y schemas compartidos
packages/api-client  Cliente tipado para la app
packages/i18n        Textos es/en
packages/theme       Paleta clara y oscura
docs/                Producto, investigación, arquitectura y ADRs
```

## Requisitos

Versiones gestionadas con [mise](https://mise.jdx.dev) (`mise.toml`):

- Bun (canary)
- Node 24
- pnpm 12.21
- Docker (para PostgreSQL + PostGIS)
- Android Studio / SDK para el development build (Xcode para iOS)

## Cómo empezar

```sh
mise install
pnpm install
docker compose up -d                 # PostgreSQL + PostGIS en 127.0.0.1:5434
cp apps/server/.env.example apps/server/.env
pnpm --filter @rodada/server dev     # API en :4000, migra al arrancar
cd apps/mobile && bun run android    # development build (no funciona con Expo Go)
```

Otros comandos útiles en la raíz: `pnpm test`, `pnpm tc` (typecheck), `pnpm lint:fix`, `pnpm fmt:fix`. Los commits siguen [Conventional Commits](https://www.conventionalcommits.org) (lo revisan los hooks de `.githooks`).

## Documentación

- [Producto](docs/producto.md): visión, historia principal, MVP y fases
- [Investigación de competencia](docs/investigacion-competencia.md)
- [Arquitectura](docs/arquitectura.md)
- [Publicación](docs/releases.md)
- Decisiones (ADRs): [SQLite local-first](docs/adr/0001-sqlite-local-first.md) · [Mapas](docs/adr/0002-mapas-apple-maps-y-maplibre-openfreemap.md) · [PostgreSQL y Effect](docs/adr/0003-postgresql-y-effect.md) · [Auto-pausa y paradas](docs/adr/0004-auto-pausa-y-paradas-estilo-strava.md)
- Backend: [Contratos](docs/contracts.md) · [Servicios Effect](docs/effect-services.md) · [Pruebas](docs/testing.md)
