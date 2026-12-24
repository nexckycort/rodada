# Effect services (server)

How server code is shaped. Read `~/Proyectos/flightdeck/.repos/effect/LLMS.md` first for the Effect APIs themselves.

## Layout

- `src/modules/<feature>/`: one folder per feature (`auth`, `bikes`, `rides`, `photos`).
  - `http.ts`: the `HttpApiBuilder.group` handlers.
  - `service.ts`: the domain service.
  - `repo.ts`: the SQL for that feature, behind its own service.
  - Other files only when they earn their place (`auth/authentication.ts` for the bearer middleware, `photos/store.ts` for `PhotoStore`, `rides/track.ts`).
- `src/migrations/`: one file per migration (`0001_init.ts`, …) registered in `migrations/index.ts`. They run at startup, in order, once.
- `src/infrastructure/`: what several features share: the database (`db/`), the HTTP edge (`http/`) and observability.
- `src/config/env.ts`: every setting the server reads, through `Config`.
- `src/app.ts`: the only place layers get wired together.

## Handlers stay thin

A handler calls **one** service method and returns its result. The user comes from `CurrentUser`, which the `Authentication` middleware provides:

```ts
.handle('get', ({ params }) =>
  CurrentUser.use((user) => rides.get(user.userId, params.id))
)
```

No business rules, no persistence, no error mapping beyond what the contract declares.

## Services

- `Context.Service<Self>()(id, { make })` with a `static readonly layer = Layer.effect(Self, Self.make)`; the shape is inferred from `make`. Write the interface inline instead when the service has several implementations (`PhotoStore`). Dependencies come from the environment (`yield* RidesRepo`), never from imports of other layers.
- Every service method is `Effect.fn('Service.method')`. That name is the span name in traces, so a method without it doesn't show up.
- Storage lives behind its own service so it can be swapped without touching the domain: SQL in `<Feature>Repo`, photo bytes in `PhotoStore` (on disk under `UPLOADS_DIR` today, S3 later).

## Database

- `@effect/sql-pg` (`PgClient`) on PostgreSQL with PostGIS. `infrastructure/db/client.ts` builds the client from `DATABASE_URL` and runs the migrations before anything else starts.
- Names are transformed: write camelCase in TypeScript (`sql.insert({ userId })`) and snake_case in SQL; rows come back camelCase.
- **Every query filters by `user_id`.** A user never reads, overwrites or deletes another user's rows; a foreign id behaves like a missing one (`404`).
- Decode rows with `SqlSchema.findAll`/`findOneOption` and the contract schema, shaping the row in SQL (`epoch_ms(...)`, `json_build_object(...)`) so it matches.
- Writes the app retries are upserts: `INSERT … ON CONFLICT (id) DO UPDATE … WHERE <table>.user_id = EXCLUDED.user_id`. `excludedSet` (`db/upsert.ts`) writes the `SET` list.
- Multi-statement writes run in `sql.withTransaction`.

## Errors

- **Expected failures:** a `Schema.TaggedError` declared in the contract with its `httpApiStatus`. Raise it from the service (`return yield* new RideNotFound()`).
- **Database failures** (`SqlError`, a row that doesn't decode, a row that should exist and doesn't): each repo method ends with `internalErrors(errors)` (`db/unexpected.ts`), which records the cause with `ErrorCapture` and fails with `InternalError { traceId }` (500).
- **Failures of other infrastructure we call:** a `Data.TaggedError` local to that client. Map it to a contract error where it reaches a handler.
- **Never `Effect.die` / `orDie`** outside tests (enforced by lint). A defect becomes an opaque `InternalError { traceId }` (500), and the cause only reaches the logs.
- Catch by tag (`Effect.catchTag`/`catchTags`) or by refinement, not with a catch-all, so new errors aren't swallowed by accident.

## The HTTP edge (`src/infrastructure/http/`)

Two middlewares apply to the whole API (declared in `packages/contracts/src/api.ts`):

- `RequestValidation`: any schema failure (params, query, payload) becomes `InvalidRequest { message, kind }` (400) and logs a warning.
- `ErrorBoundary`: any defect is recorded by `ErrorCapture` (logs today; Sentry later) and answered with `InternalError { traceId }` (500).

`Authentication` (`modules/auth/authentication.ts`) applies to every contract group except `picoYPlaca`, which is public: it asks Better Auth (`Auth`, `modules/auth/service.ts`) for the session behind the bearer token and provides `CurrentUser`. Better Auth itself is a plain `HttpRouter` route on `/api/auth/*` (`BetterAuthRoutes`) that hands the web `Request` to `auth.handler`.

## Outbound HTTP

Use `HttpClient` from `effect/http` (lint rejects `fetch` in the server). It gives typed errors, timeouts and spans.

## Observability

`infrastructure/observability/otlp.ts` exports traces, metrics and logs with Effect's own OTLP exporter when `OTEL_EXPORTER_OTLP_ENDPOINT` is set.
