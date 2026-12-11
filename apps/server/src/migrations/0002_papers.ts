import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`
    CREATE TABLE bike_documents (
      bike_id uuid PRIMARY KEY REFERENCES bikes (id) ON DELETE CASCADE,
      plate text NOT NULL,
      owner_document_type text NOT NULL,
      owner_document text NOT NULL,
      soat_expires_on date,
      inspection_expires_on date,
      checked_at timestamptz
    )
  `

  yield* sql`
    CREATE TABLE bike_fine_statement (
      bike_id uuid PRIMARY KEY REFERENCES bikes (id) ON DELETE CASCADE,
      plate text NOT NULL,
      total double precision NOT NULL,
      checked_at timestamptz NOT NULL,
      fines jsonb NOT NULL
    )
  `
})
