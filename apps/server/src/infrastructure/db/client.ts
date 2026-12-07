import { PgClient } from '@effect/sql-pg'
import { Effect, Layer, String } from 'effect'
import { Migrator } from 'effect/sql'
import { env } from '../../config/env.ts'
import { migrations } from '../../migrations/index.ts'

const PgLive = Layer.unwrap(
  Effect.gen(function* () {
    const url = yield* env.databaseUrl
    return PgClient.layer({
      url,
      applicationName: 'rodada-server',
      transformQueryNames: String.camelToSnake,
      transformResultNames: String.snakeToCamel,
    })
  })
)

const MigrationsLive = Layer.effectDiscard(
  Migrator.make({})({ loader: Migrator.fromRecord(migrations) })
)

export const DatabaseLive = MigrationsLive.pipe(Layer.provideMerge(PgLive))
