# AGENTS.md

Rodada: app gratuita para grabar rodadas en moto (Expo app en `apps/mobile`, API Effect + PostgreSQL en `apps/server`, contrato HTTP en `packages/contracts`, cliente en `packages/api-client`, algoritmos GPS puros en `packages/core`). Pensada para Android de gama media en Latinoamérica: la grabación nunca pierde datos, funciona sin señal y sincroniza después. Producto y arquitectura: `docs/producto.md` y `docs/arquitectura.md`.

Lint, format, typecheck, tests and git hooks enforce the conventions. Run `bun lint`, `bun fmt`, `bun run typecheck` and `bun run test` in every project you touch.

## Icons

Use native icons through `Icon` (`@/components/ui/icon`), which wraps `expo-symbols` and hides the drawing from screen readers: SF Symbols on iOS, Material Symbols on Android. No icon fonts. An icon-only button needs its own `accessibilityLabel`.

## Vendored repositories

Effect is vendored at `~/Proyectos/flightdeck/.repos/effect` (pinned to `effect@4.1.7`) as read-only reference material.

| Path                                   | Upstream                                                | Pinned to      |
| -------------------------------------- | ------------------------------------------------------- | -------------- |
| `~/Proyectos/flightdeck/.repos/effect` | [Effect-TS/effect](https://github.com/Effect-TS/effect) | `effect@4.1.7` |

- Use vendored repositories as read-only reference material when working with related libraries.
- Prefer examples and patterns from the vendored source code over generated guesses, `node_modules` type declarations or web search results.
- Do not edit files under `.repos/` unless explicitly asked.
- Do not import from `.repos/`. Application code keeps importing from normal package dependencies (`effect`, `@effect/*`).
- `.repos/` follows its own conventions (`AGENTS.md`, formatting, tooling). They don't apply to this project.

### Effect

When writing Effect code, inspect `~/Proyectos/flightdeck/.repos/effect/` for idiomatic usage, tests, module structure and API design. Treat it as the source of truth for Effect patterns.

- **Always read `~/Proyectos/flightdeck/.repos/effect/LLMS.md` before writing any Effect code.** It indexes the runnable examples in `~/Proyectos/flightdeck/.repos/effect/ai-docs/src/`.
- Module guides (large, read in chunks): `packages/effect/SCHEMA.md`, `HTTPAPI.md`, `CONFIG.md`.
- Where to look for what we use:
  - `effect` → `packages/effect/src/<Module>.ts`, tests in `packages/effect/test/`
  - `effect/http`, `effect/http-api` → `packages/effect/src/http/`, `packages/effect/src/http-api/`
  - `@effect/sql-pg` → `packages/sql/pg/`
  - `@effect/platform-bun` → `packages/platform/bun/`
  - `@effect/opentelemetry` → `packages/opentelemetry/`

### Updating

Keep the pinned tag in sync with the `effect` version in `pnpm-workspace.yaml`:

```sh
git subtree pull --prefix=~/Proyectos/flightdeck/.repos/effect https://github.com/Effect-TS/effect.git effect@<version> --squash
```

Then update the "Pinned to" column above.

## Mobile views

A mobile view isn't done until it has been reviewed against both skills in `.agents/skills/`, and every violation found has been fixed:

- [`vercel-composition-patterns`](.agents/skills/vercel-composition-patterns/SKILL.md): composition over boolean props, explicit variants, compound components, state in providers.
- [`vercel-react-native-skills`](.agents/skills/vercel-react-native-skills/SKILL.md): list performance, no falsy `&&` in JSX, destructured functions for the React Compiler, safe areas, native UI primitives.

Read each `SKILL.md`, then the `rules/*.md` that apply to the view. In the final report, say what the review found and what was fixed.

### Loading states

- Use `Skeleton` (`@/components/ui/skeleton`) while a screen waits for content whose layout is known: lists, cards, detail screens, summaries. Shape it like the real content (same rows, heights and cards, two or three rows are enough) and keep it in the screen's own components, not as a generic "loading screen".
- Use a spinner when the user is waiting on an action (`Pay`, `Continue`, sign in: the spinner goes in the disabled button) or when the shape of what's coming is unknown (map waiting for GPS, QR scanner, dialogs).
- Never render placeholder values (`$0`, empty fields) while data is loading.

## Server and contracts

- Read `docs/effect-services.md` before writing server code: thin handlers, `Effect.fn('Service.method')` on every service method, tagged errors, never `Effect.die`/`orDie`, `HttpClient` instead of `fetch`.
- Read `docs/contracts.md` before changing `packages/contracts`: old app versions keep calling us, so extendable enums use `literalsWithFallback`, and every list is paginated with a cursor (`PageQuery`/`Page`).
- `contracts` never imports server or app code; `api-client` depends only on `contracts`. Import workspace packages by name, never by relative path.

## Testing

Tests use `bun:test` and sit next to the code they test. Read `docs/testing.md` before writing one.

- `*.test.ts`: unit, pure logic, no I/O. `*.integration.test.ts`: the real system end to end, faking only what leaves the server.
- Server: integration tests only, against the real routes in-process (`makeTestApp`) and a real PostgreSQL (`docker compose up -d`, see `docs/testing.md`). Every paginated list needs a pagination test. Use the testkit in `apps/server/testkit/` (`makeTestApp`, `testEffect`).
- Core: unit tests over synthetic and recorded GPS tracks (`packages/core/fixtures/`).
- Mobile: unit tests only, for pure logic (no component rendering), plus `src/dependency-graph.test.ts`, which fails on import cycles.
- Run `bun run test` in the touched project before finishing a change.

## File size limit

A pre-commit hook (`.githooks/pre-commit`) rejects staged files over 5,000 tokens (bytes / 4, i.e. 20 KB). Keep files small and split by responsibility before they reach the limit. Generated files (lockfiles, codegen, migrations) are exempt via `linguist-generated=true` in `.gitattributes`.

## Commits and PR titles

Use conventional commit-style messages and PR titles: `type(scope): summary`.

Valid types are `feat`, `fix`, `docs`, `chore`, `refactor` and `test`. Scopes are optional; use the affected package or area when helpful, e.g. `server`, `mobile`, `contracts`, `api-client`, `auth`, `rides` or `recording`.

Examples: `fix(server): treat an unset NODE_ENV as production`, `docs: add README with project overview`, `chore: add the effect agent skill`.

## Style guide

### General principles

- Follow the existing code style: check neighboring files for patterns before writing new code.
- If a workaround needs a paragraph-long comment to justify it, the code is wrong: fix the code.
- No comments, except a _why_ the code can't express. The `rodada/no-comments` lint rule enforces it. See [Comments](#comments).
- Keep things in one function unless composable or reusable.
- Validate unknown values once at the boundary that owns them. Pass typed values inward instead of repeating `typeof value === "object"` and property-existence checks. Do not defensively revalidate values already guaranteed by a schema, constructor or internal type.
- Do not extract single-use helpers preemptively. Inline the logic at the call site unless the helper is reused, hides a genuinely complex boundary, or has a clear independent name that improves the caller.
- Before adding complexity for a speculative or vanishingly unlikely race or security edge case, explain the concrete failure mode, likelihood and complexity cost to the user and get their buy-in. Do not silently expand scope for theoretical robustness.
- Avoid `try`/`catch` where possible.
- Avoid the `any` type.
- Use Bun APIs when possible, like `Bun.file()` (server and scripts; the mobile app doesn't run on Bun).
- Rely on type inference when possible; avoid explicit type annotations or interfaces unless necessary for exports or clarity.
- Prefer functional array methods (`flatMap`, `filter`, `map`) over `for` loops; use type guards on `filter` to keep type inference downstream.
- In Effect generators, bind services to named variables before calling methods. Do not use nested service yields such as `yield* (yield* Foo.Service).bar()`.
- Reduce the total variable count by inlining a value that is only used once.

```ts
// Good
const journal = await Bun.file(path.join(dir, 'journal.json')).json()

// Bad
const journalPath = path.join(dir, 'journal.json')
const journal = await Bun.file(journalPath).json()
```

### Destructuring

Avoid unnecessary destructuring. Use dot notation to preserve context.

```ts
// Good
obj.a
obj.b

// Bad
const { a, b } = obj
```

### Imports

- Never alias imports. Do not use `import { foo as bar } from '...'` or renamed imports like `resolve as pathResolve`.
- Never use type-position `import('...')` references such as `client={posthog as import('posthog-react-native').PostHog}`; add an `import type` at the top instead. Only when two imports genuinely collide on a name and no other option exists, an aliased type import (`import type { Session as AuthSession } from '...'`) is permitted as a last resort — still strongly preferred not to.
- Never use star imports (`import * as Foo from '...'`, `import type * as Foo from '...'`) for our own code or for libraries that export their namespaces by name. Import the namespace by name instead: `import { Effect, Schema } from 'effect'`, then reference `Schema.String`.
- Star imports are allowed only for third-party modules that have no namespace export and are documented that way: Expo SDK modules (`import * as SecureStore from 'expo-secure-store'`), `react` in `components/ui`, and the Drizzle schema object passed to the adapter.
- Prefer dynamic imports for heavy modules that are only needed in selected code paths, especially in startup-sensitive entrypoints (`apps/server/src/main.ts`, scripts). Destructure dynamic import bindings near the top of the narrowest scope that needs them so they read like normal imports. Avoid inline chains such as `await import('./module').then((mod) => mod.value())` or `(await import('./module')).value()`. Keep branch-specific imports inside the branch that needs them to preserve lazy loading.

### Variables

Prefer `const` over `let`. Use ternaries or early returns instead of reassignment.

```ts
// Good
const foo = condition ? 1 : 2

// Bad
let foo
if (condition) foo = 1
else foo = 2
```

### Control flow

Avoid `else` statements. Prefer early returns.

```ts
// Good
function foo() {
  if (condition) return 1
  return 2
}

// Bad
function foo() {
  if (condition) return 1
  else return 2
}
```

### Complex logic

When a function has several validation branches or supporting details, make the main function read as the happy path and move supporting details into small helpers below it.

```ts
// Good
export const toVehicle = (record: VehicleRecord, today: Date): Vehicle => ({
  ...record,
  status: vehicleStatus(record),
  alerts: vehicleAlerts(record, today),
})

const vehicleStatus = (vehicle: VehicleRecord) => {
  ...
}
```

- Keep helpers close to the code they support, below the main export when that improves readability.
- Do not over-abstract simple expressions into many single-use helpers; extract only when it names a real concept like `vehicleStatus` or `vehicleAlerts`.
- Do not return `Effect` from helpers unless they actually perform effectful work. Synchronous parsing, validation and option building stay synchronous.
- Prefer Effect schema helpers such as `Schema.UnknownFromJsonString` and `Schema.decodeUnknownOption` over a manual `JSON.parse` wrapped in `Effect.try` when parsing untrusted JSON strings.

### Comments

Comments are banned by default: the `rodada/no-comments` lint rule enforces it, and `comments-baseline.json` sets how many each file may have.

- A comment is allowed only for a _why_ the code can't express and the next person would otherwise break: a platform bug, a legacy or upstream quirk, a store or security constraint, a value that looks arbitrary but isn't. Keep it to one line, next to the code it explains.
- Never comment _what_ the code does, and never excuse a hack: fix it, or open an issue.
- Adding a comment means raising that file's count in `comments-baseline.json` in the same PR, so the reviewer approves it explicitly. After removing one, run `bun scripts/lint/comments-baseline.ts`.
- Lint directives with their reason (`// oxlint-disable-next-line rule -- why`) and JSDoc types in `.js` files don't count.
- To audit the comments that remain, use the `delete-comment` skill.

```ts
// Good: a platform workaround nobody would guess from the code
// Above the active slot, or Android drops focus when it's reordered.

// Bad: restates what the code or its structure already shows
/** Feature flags returned by the server. */
// Mock until flags come from a real provider.
// Public: the app reads these before there is a session. (the route is `/public/` and its sibling has `SessionAuth`)
```
