import { afterAll, beforeAll } from 'bun:test'
import { PgClient } from '@effect/sql-pg'
import { Effect, Redacted } from 'effect'
import { SqlClient } from 'effect/sql'

const SERVER_URL =
  Bun.env.RODADA_TEST_DATABASE_URL ??
  'postgres://rodada:rodada@127.0.0.1:5434/rodada'

const BUSY_POSTGRES_TIMEOUT = 30_000

export const onDatabase = <A>(
  url: string,
  statement: (sql: SqlClient.SqlClient) => Effect.Effect<A, unknown>
) =>
  Effect.runPromise(
    SqlClient.SqlClient.use(statement).pipe(
      Effect.provide(PgClient.layer({ url: Redacted.make(url) }))
    )
  )

export const testDatabase = () => {
  const name = `rodada_test_${crypto.randomUUID().replaceAll('-', '')}`
  const url = new URL(SERVER_URL)
  url.pathname = `/${name}`

  beforeAll(
    () =>
      onDatabase(
        SERVER_URL,
        (sql) => sql`CREATE DATABASE ${sql(name)}`.unprepared
      ),
    BUSY_POSTGRES_TIMEOUT
  )
  afterAll(
    () =>
      onDatabase(
        SERVER_URL,
        (sql) =>
          sql`DROP DATABASE IF EXISTS ${sql(name)} WITH (FORCE)`.unprepared
      ),
    BUSY_POSTGRES_TIMEOUT
  )

  return url.href
}
