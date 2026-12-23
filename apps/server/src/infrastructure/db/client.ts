import { PgClient } from '@effect/sql-pg'
import { Effect, Layer, Redacted, String } from 'effect'
import { Migrator } from 'effect/sql'
import { env } from '../../config/env.ts'
import { migrations } from '../../migrations/index.ts'

const pgLive = (url: Redacted.Redacted) =>
  PgClient.layer({
    url,
    applicationName: 'rodada-server',
    transformQueryNames: String.camelToSnake,
    transformResultNames: String.snakeToCamel,
  })

const migrationsLive = (url: Redacted.Redacted) =>
  Layer.effectDiscard(
    Migrator.make({})({ loader: Migrator.fromRecord(migrations) })
  ).pipe(Layer.provide(pgLive(url)))

export const databaseLiveFor = (url: Redacted.Redacted) =>
  migrationsLive(url).pipe(Layer.provideMerge(pgLive(url)))

export const DatabaseLive = Layer.unwrap(
  Effect.map(env.databaseUrl, databaseLiveFor)
)
