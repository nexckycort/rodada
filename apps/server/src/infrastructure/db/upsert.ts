import { String } from 'effect'
import type { SqlClient } from 'effect/sql'

export const excludedSet = (
  sql: SqlClient.SqlClient,
  columns: readonly string[]
) =>
  sql.literal(
    columns
      .map(String.camelToSnake)
      .map((column) => `${column} = EXCLUDED.${column}`)
      .join(', ')
  )
