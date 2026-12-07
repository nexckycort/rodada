# ADR 0003: PostgreSQL propio + backend en Effect v4

Estado: aceptada · Diciembre 2026 · Reemplaza la propuesta inicial de Supabase

## Contexto

Hace falta respaldo, sincronización y, después, funciones sociales y de grupo. EatSleepRIDE cerró por costos de servidor, así que queremos infraestructura barata, portable y sin atarnos a un proveedor. El equipo ya trabaja con el patrón de Flightdeck (contratos compartidos y servidor en Effect).

## Decisión

- **PostgreSQL con PostGIS** propio (local con `docker compose`).
- **Servidor en Bun + Effect v4**: `HttpApi` definido en `packages/contracts`, `@effect/sql-pg`, módulos http / service / repo, cliente tipado en `packages/api-client`.
- **Auth con [Better Auth](https://better-auth.com)** sobre el mismo PostgreSQL, montado en `/api/auth/*` dentro del servidor Effect (correo + contraseña, plugin `bearer()` para la app y `expo()` para el cliente Expo). Sus tablas (`user`, `session`, `account`, `verification`) se crean con el Migrator de `@effect/sql`, como las demás.
- Fotos detrás de un servicio **PhotoStore**: disco al inicio, S3 (o compatible) después.
- Sync local-first: ids UUID del cliente y **upserts idempotentes**.
- **No Supabase.**

## Consecuencias

- Control total de costos y datos; se puede correr en un VPS barato.
- Contratos tipados de punta a punta; cambios incompatibles se detectan en pruebas.
- Auth no es código propio: Better Auth da registro, ingreso, sesiones y, más adelante, login social o magic link con plugins. Lo envolvemos en un servicio Effect (`Auth`) para que el resto del servidor no dependa de su API.
- Asumimos lo que Supabase daba hecho: almacenamiento de archivos, aislamiento por usuario (en el código del repo, no con RLS) y, en fase 2, tiempo real para grupos.
- Pruebas de integración en proceso contra Postgres real.
