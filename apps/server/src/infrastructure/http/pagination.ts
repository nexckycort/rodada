import { Cursor, InvalidCursor } from '@rodada/contracts'
import { Effect, Option, Schema } from 'effect'

export const DEFAULT_LIMIT = 20

export const encodeCursor = <S extends Schema.Codec<unknown, unknown>>(
  schema: S,
  position: S['Type']
) =>
  Cursor.make(
    Buffer.from(
      Schema.encodeSync(Schema.fromJsonString(schema))(position)
    ).toString('base64url')
  )

export const decodeCursor = <S extends Schema.Codec<unknown, unknown>>(
  schema: S,
  cursor: Cursor
) =>
  Schema.decodeUnknownOption(Schema.fromJsonString(schema))(
    Buffer.from(cursor, 'base64url').toString()
  ).pipe(
    Option.match({
      onNone: () => Effect.fail(new InvalidCursor()),
      onSome: Effect.succeed,
    })
  )
