# Testing

All tests use [`bun:test`](https://bun.com/docs/test). Each project is tested separately:

```sh
pnpm -r run test                    # the whole monorepo
cd apps/server && bun test          # one project
bun test src/modules/rides          # one folder
bun test -t 'walks every page'      # by name
bun run test:coverage               # with coverage (text + coverage/lcov.info)
```

CI (`.github/workflows/quality.yml`) runs `bun run test:coverage` in each project, after the typecheck. The table ends up in the job summary and `lcov.info` in the artifacts (`coverage-<project>`).

## Coverage

There is no minimum threshold: a mandatory percentage would push us to test code that is still going to change. When reading it:

- **Look at `% Funcs`.** Bun marks lines that run when the module is imported as covered, so `% Lines` comes out high even if nobody calls the functions.
- **Only files imported by the tests appear.** A module that no test loads doesn't show up as 0%, it simply doesn't show up.
- On the server, `testkit/` and `packages/` are excluded (`bunfig.toml`).

## Levels

The file suffix tells you what the test touches:

| Suffix                  | What it tests                                                                                     | Example                     |
| ----------------------- | ------------------------------------------------------------------------------------------------- | --------------------------- |
| `*.test.ts`             | Unit. Pure logic, no network, database or disk. Should take milliseconds.                         | `api.test.ts` (contracts)   |
| `*.integration.test.ts` | The real system end to end (routes, middlewares, database). Only what leaves the server is faked. | `rides.integration.test.ts` |

## Rules

- **Next to the code.** `client.ts` is tested in `client.integration.test.ts`, in the same folder.
- **Test behavior, not implementation.** Verify what the caller sees (the HTTP response, what a later request reads back), not which internal functions were called or which rows exist.
- **Fakes only at the edge.** Replace what leaves the process, never one of our own modules. The database is not faked: it's a real PostgreSQL.
- **No `.env`.** Server tests read their configuration from `testConfig()`, never from `process.env`.
- **Deterministic.** No `sleep` and no fixed ports, and no shared state between tests: each test signs up its own users, so tests in a file never see each other's rows. To control when something finishes, use `Promise.withResolvers`.

## Server

On the server we test with integration tests only, against the real routes in-process and a real PostgreSQL with PostGIS. Start it once from the repository root:

```sh
docker compose up -d      # postgis/postgis on 127.0.0.1:5434, user/password/db `rodada`
cd apps/server && bun run test
```

Each test file gets its own database: `testDatabase()` creates `rodada_test_<random>` on that server before the file runs and drops it afterwards; the app migrates it on first use. To point the tests at another server, set `RODADA_TEST_DATABASE_URL` (CI).

Required:

- **Every endpoint** has integration tests for its happy path, its declared errors and **isolation between users** (another user's id answers `404`).
- **Idempotent writes**: sending the same `PUT` twice leaves one row.
- **Pagination**: walking every cursor page returns each item once, in order.

`apps/server/testkit/` holds the tools the tests use, not the tests themselves (those live next to each file in `src/`):

- `testEffect(name, () => Effect)`: the equivalent of `it.effect` from `@effect/vitest`. Runs the Effect with a scope that closes when the test ends.
- `testDatabase()`: call it at the top of the file; returns the URL of the file's database.
- `makeTestApp({ databaseUrl })`: the real server in-process, without opening ports (`AppRoutes`), with photos stored in a temporary folder. Passwords go through the same argon2id at its lowest cost, because every test signs users up. It returns `fetch`, `get`, `post`, `put` and `delete`; the last four take an optional bearer token.
- `fixtures.ts`: `signUp(app)` (a fresh user through `POST /api/auth/sign-up/email`; returns the `set-auth-token` bearer token), `rideInput()` and `stopInput(id)`.

```ts
const databaseUrl = testDatabase()

testEffect('cannot read a ride that is not theirs', () =>
  Effect.gen(function* () {
    const app = yield* makeTestApp({ databaseUrl })
    const owner = yield* signUp(app)
    const stranger = yield* signUp(app)
    const id = crypto.randomUUID()
    yield* app.put(`/api/rides/${id}`, rideInput(), owner.token)

    const response = yield* app.get(`/api/rides/${id}`, stranger.token)

    expect(response.status).toBe(404)
  })
)
```

## Core

Unit tests over synthetic and recorded GPS tracks (`packages/core/fixtures/`).

## Mobile

Unit tests only (`*.test.ts`) for the pure logic in `src/`. `src/dependency-graph.test.ts` also fails on import cycles: Metro initializes a cycle in an order that leaves some import `undefined` at startup. Nothing renders React Native components, so no emulator is needed.

## Types

In `packages/contracts`, `packages/api-client` and `apps/mobile`, `tsconfig.json` excludes the tests and `tsconfig.test.json` includes them with the Bun types. `bun run typecheck` checks both, so code that also runs in React Native can't use `Bun.*` without failing the typecheck.
