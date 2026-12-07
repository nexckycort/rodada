import { afterAll, beforeAll } from 'bun:test'
import { PgClient } from '@effect/sql-pg'
import { Effect, Redacted } from 'effect'
import { SqlClient } from 'effect/sql'

const SERVER_URL =
  Bun.env.RODADA_TEST_DATABASE_URL ??
  'postgres://rodada:rodada@127.0.0.1:5434/rodada'

const onServer = (
  statement: (sql: SqlClient.SqlClient) => Effect.Effect<unknown, unknown>
) =>
  Effect.runPromise(
    SqlClient.SqlClient.use(statement).pipe(
      Effect.provide(PgClient.layer({ url: Redacted.make(SERVER_URL) }))
    )
  )

export const testDatabase = () => {
  const name = `rodada_test_${crypto.randomUUID().replaceAll('-', '')}`
  const url = new URL(SERVER_URL)
  url.pathname = `/${name}`

  beforeAll(() =>
    onServer((sql) => sql`CREATE DATABASE ${sql(name)}`.unprepared)
  )
  afterAll(() =>
    onServer(
      (sql) => sql`DROP DATABASE IF EXISTS ${sql(name)} WITH (FORCE)`.unprepared
    )
  )

  return url.href
}
