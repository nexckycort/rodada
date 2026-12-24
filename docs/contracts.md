# API contracts (`packages/contracts`)

The contract is the only thing the server and the apps share. Old app versions stay installed for months and can't be forced to update, so **every change is reviewed as if those versions were still calling us**.

## Layers

- `contracts` depends only on `effect`. It never imports server or app code (not even `@rodada/core`: its schemas mirror the core types by hand).
- `api-client` depends only on `contracts`.
- Workspace packages are imported by name (`@rodada/contracts`), never by relative path (enforced by lint).
- `effect` is a peer dependency of both packages, and the server and the apps consume them `injected`, so there is a single copy of `effect` at runtime. With two copies, Schema checks fail across them. CI runs `scripts/check-single-effect.ts` in every project.
- Injected packages are copies: after adding a file to `contracts` (or `core`), run `pnpm --filter <consumer> install` so the consumer sees it.

## The API

`Api` (`src/api.ts`) groups the endpoints by feature, one `src/modules/<feature>/contract.ts` each:

| Group       | Endpoints                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`      | `POST /api/auth/sign-up`, `POST /api/auth/sign-in`, `POST /api/auth/sign-out`, `GET /api/me`                                                                              |
| `bikes`     | `GET /api/bikes`, `PUT /api/bikes/:id`, `DELETE /api/bikes/:id`                                                                                                           |
| `rides`     | `GET /api/rides`, `GET /api/rides/totals?range=week\|month\|year\|all&timeZone=…`, `GET /api/rides/:id`, `PUT /api/rides/:id`, `DELETE /api/rides/:id`                    |
| `photos`    | `PUT /api/rides/:rideId/stops/:stopId/photos/:photoId` (raw `image/jpeg`, 8 MB max), `GET /api/photos/:photoId`, `DELETE /api/photos/:photoId`                                                           |
| `documents` | `GET /api/bikes/:id/documents`, `POST /api/bikes/:id/documents/refresh` — SOAT y tecnomecánica desde el RUNT                                                              |
| `fines`     | `GET /api/bikes/:id/fines/summary`, `GET /api/bikes/:id/fines`, `POST /api/bikes/:id/fines/refresh` — multas de tránsito desde SIMIT                                      |
| `garage`    | `GET /api/bikes/:bikeId/garage`, `PUT /api/garage/:id`, `DELETE /api/garage/:id` — services, fill-ups, expenses, documents and service plans, one tagged `data` per entry |
| `sync`      | `GET /api/sync/changes?cursor=…` — what changed since the cursor, deletions included                                                                                      |
| `live`      | `PUT /api/live/:id`, `PUT /api/live/:id/position`, `DELETE /api/live/:id` — share where I am during a ride |
| `groups`    | `PUT /api/groups/:id`, `POST /api/groups/join`, `POST /api/groups/:id/sync`, `DELETE /api/groups/:id/members/:memberId`, `DELETE /api/groups/:id` — ride in a group and see each other |
| `picoYPlaca` | `GET /api/pico-y-placa` — motorcycle restrictions by city, public and read only |
| `emergency` | `PUT /api/emergency/:id`, `PUT /api/emergency/:id/all-clear` — email the rider's emergency contacts when nobody answers the crash alarm |
| `routing`   | `POST /api/routes/plan`, `GET /api/places?q=…` — plan a route with curves and search a place |

`api.test.ts` pins every route and status. `GET /health`, the docs (`/docs`, `/openapi.json`), the page of a live share (`GET /live/:token`, `GET /live/:token/position`) and the group invitation (`GET /g/:code`) live outside the contract.

The `documents` and `fines` groups are consultations against the RUNT and SIMIT, not synced data: they are read from the server on demand and keyed to the bike. The bike's plate and the owner's document live server-side (`bike_documents`), collected the first time the rider refreshes.

## Local first: client ids and idempotent writes

The app records offline and syncs later, so **the client generates every id** (UUID) and writes are `PUT`s that upsert:

- Sending the same `PUT` twice leaves one row. Retrying a sync is always safe.
- `PUT /api/rides/:id` carries the whole ride, stops included. Stops missing from the payload are deleted (with their photos).
- An id that belongs to another user answers `404`, the same as an id that doesn't exist.
- A ride's `bikeId` is kept only if that bike already belongs to the user; otherwise it's stored as `null`. Sync bikes before rides, and re-send the ride if its bike arrived later.
- Timestamps are epoch milliseconds (`EpochMillis`), like in `@rodada/core`.

## Pulling changes

`GET /api/sync/changes` is how a phone catches up, and how a new phone recovers everything:

- Triggers on `bikes`, `rides` and `garage_entries` keep one row per entity in `sync_changes` with an increasing revision, so no repo has to remember to announce a write.
- The answer always carries a `cursor` to store and send next time, even when there is nothing new; `hasMore` says whether to ask again right away.
- Bikes and garage entries come whole. A ride comes as its version (`editedAt`, the phone's clock, and its photo ids), so the app downloads the track with `GET /api/rides/:id` only when it doesn't already have that version.
- An app that has unsent edits of an entity keeps its own version and sends it. A garage `PUT` older than what the server has (`editedAt`) is ignored and answers the newer version.

## Live location

- `PUT /api/live/:id` starts a share and answers the link; repeating it answers the same link. A rider has one share at a time and it expires after 12 hours.
- `PUT /api/live/:id/position` never creates a share, so a position that arrives after `DELETE` answers `404` instead of bringing it back. An older position than the stored one is ignored.
- Only the last position is stored, and stopping erases it.
- The link carries a random token that is not the share's id. Whoever has it sees the rider's name and last position, without an account.

## Group rides

- A rider is in one group at a time: creating or joining another one leaves the previous. A group has 30 members at most and expires after 12 hours. The organizer is whoever has been in it the longest, so when they leave the next one takes over.
- `PUT /api/groups/:id` creates the group with an id from the client; repeating it as the organizer updates the name and the meeting point. The code and the expiry never change.
- `POST /api/groups/join` takes the code. Ten attempts per account and 100 per address every 10 minutes, right or wrong, then `429`. A wrong code, an expired group and one that removed me all answer the same `404`.
- `POST /api/groups/:id/sync` is the only request while riding: it sends my position (or `null`, which erases it) and answers the group with everyone's last one. `sentAt` orders the requests of a phone, so a late position never replaces a newer one nor comes back after a `null`. Ages are computed from the phone's own clock (`sentAt - at`), so a wrong clock doesn't matter.
- `members` is not paginated: it is bounded by the 30 members and the map needs them together.
- `DELETE /api/groups/:id/members/:memberId` with my own member id (`me`) is leaving, and I can come back with the code. The organizer removing someone else also blocks their return.
- Only the last position is stored. It goes away with the member, the group, or the sweep that erases expired groups every 5 minutes. Outside the group every route answers `404`.

## Pico y placa rules

- `GET /api/pico-y-placa` needs no account. It serves the versioned rules of `@rodada/core` as one document, bounded by the number of cities, so it isn't paginated.
- The app keeps the highest `version` between its own copy and the server's. A mode, effect or kind it doesn't know decodes as `'unknown'` and shows as unconfirmed.
- A rule that doesn't fit this shape needs a new route: see [`pico-y-placa.md`](pico-y-placa.md).

## Emergency alert

- `PUT /api/emergency/:id` emails up to 5 addresses with the last position. Repeating it only writes to whoever has not received it, so the app retries until `failed` is 0. `limited` counts the addresses the server refused to write to.
- Limits, because sign-up does not verify the email: 5 alerts a day per rider, 5 a day per address whoever sends them, fixed texts, and the rider's name loses anything that could become a link. An alert older than 6 hours answers `422`.
- `PUT /api/emergency/:id/all-clear` writes only to the addresses that got the alert, once.
- The server never stores the addresses (only an HMAC, to count) nor the position, and forgets everything after 7 days.
- `503` means no email went out: retry. Without `RESEND_API_KEY` it is always `503`.

## Planning routes

- `POST /api/routes/plan` stores nothing: the answer is the route and the phone keeps it. `trip` is `oneWay`, `roundTrip` or `loop`; another `variant` of a loop is another road.
- What the rider asked to avoid is a preference. The answer says how much is left (`surface.unpavedM`, `tollM`, `highwayM`) and how much of the surface is unknown (`surface.unknownM`).
- A planned route carries its turns in `steps`: `point` is an index into `points`, and new kinds of turn decode as `unknown` in older apps.
- `422 RouteNotFound` says why (`noRoadNearby`, `outsideArea`, `notConnected`), `429 RoutingLimitReached` says when to try again and `503 RoutingUnavailable` means the engine is down or not configured.
- `GET /api/places` answers at most 8 places, so it is not paginated.

## Authentication

Accounts and sessions are [Better Auth](https://better-auth.com), mounted by the server at `/api/auth/*`. Those routes are **not** in the contract (the app talks to them with the Better Auth client, `@better-auth/expo`):

- `POST /api/auth/sign-up/email` `{ email, password, name }` and `POST /api/auth/sign-in/email` `{ email, password }`: answer `{ token, user }` plus the `set-auth-token` header (bearer plugin).
- `POST /api/auth/sign-out`, `GET /api/auth/get-session`.
- `POST /api/auth/email-otp/request-password-reset` `{ email }` and `POST /api/auth/email-otp/reset-password` `{ email, otp, password }`: a forgotten password, with a code sent by email.
- `POST /api/auth/delete-user` `{ password }`: deletes the account with its bikes, garage, rides and photos.

Every other request sends `Authorization: Bearer <set-auth-token>`. Sessions last 180 days. The `Authentication` middleware (all contract groups except `picoYPlaca`) validates the session with Better Auth, answers `401 Unauthorized` and provides `CurrentUser` (`userId`, `sessionId`, `user`) to the handlers. User ids are Better Auth's strings, not UUIDs.

## Evolving responses without breaking old apps

- **Enums the server may extend** (statuses, kinds, levels) use `literalsWithFallback([...], 'unknown')`. An app that doesn't know a new value decodes it as `'unknown'` instead of failing the whole response. The server never sends `'unknown'` (encoding it fails). `StopKind` is one.
- Requests use closed `Schema.Literals` (`StopInput.kind`), so the server never stores a value it doesn't know.
- Closed `Schema.Literals` are only for values the server will never extend (`FuelUnit`, `TotalsRange`), and for requests.
- **Adding** an optional response field is safe; old apps ignore it.
- **Removing or renaming** a field, or making an optional one required, is a breaking change: add the new field, keep the old one until no supported app version reads it.
- New statuses on an endpoint, or route changes, show up in `api.test.ts`. Update it on purpose, never to make it pass.

## Lists

Every list endpoint is paginated with a cursor. A bare array response fails `api.test.ts`.

```ts
HttpApiEndpoint.get('list', '/api/rides', {
  query: PageQuery, // { cursor?, limit? (1..100, default 20) }
  success: Page(RideSummary), // { data: RideSummary[], nextCursor: Cursor | null }
  error: InvalidCursor, // 400: unknown or expired cursor
})
```

- A list that is small and bounded by nature may return everything at once. `GET /api/bikes` does (`BikeList`): a rider has a handful of bikes and the screen shows them all together. A list that can grow without limit (rides) is never an exception.
- The cursor is opaque: clients pass back `nextCursor` as-is and stop when it's `null`.
- On the server, lists read from the database are keyset-paginated: `encodeCursor`/`decodeCursor` (`infrastructure/http/pagination.ts`) carry the last row's sort key (`startedAt`, `id` for rides).
- In the app, `api.<group>.<list>.infiniteQueryOptions()` feeds `useInfiniteQuery`. It only exists on paginated endpoints.

## Binary endpoints

Photos aren't JSON. The upload payload is `HttpApiSchema.StreamUint8Array({ contentType: 'image/jpeg', maxBytes })`, so the server answers an empty `413` before reading a body over 8 MB. The download is `Schema.Uint8Array` with `asUint8Array({ contentType: 'image/jpeg' })`. React Native's `fetch` can't stream a request body, so the app uploads with `uploadStopPhoto` from `@rodada/api-client` instead of the derived client.

## Errors every endpoint can return

| Status | Body                               | When                                                  |
| ------ | ---------------------------------- | ----------------------------------------------------- |
| 400    | `InvalidRequest { message, kind }` | Params, query or payload don't match the schema       |
| 401    | `Unauthorized`                     | Missing, unknown or expired token (private endpoints) |
| 500    | `InternalError { traceId }`        | Unexpected failure; search the logs for `traceId`     |

Plus whatever each endpoint declares.
