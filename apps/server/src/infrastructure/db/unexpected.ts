import { InternalError } from '@rodada/contracts'
import { Cause, Effect, Schema } from 'effect'
import { SqlError } from 'effect/sql'
import type { ErrorCapture } from '../http/errors.ts'

type Unexpected =
  | SqlError.SqlError
  | Schema.SchemaError
  | Cause.NoSuchElementError

const isUnexpected = <E>(error: E): error is Extract<E, Unexpected> =>
  SqlError.isSqlError(error) ||
  Schema.isSchemaError(error) ||
  Cause.isNoSuchElementError(error)

export const internalErrors =
  (errors: (typeof ErrorCapture)['Service']) =>
  <A, E, R>(self: Effect.Effect<A, E, R>) =>
    Effect.catchIf(self, isUnexpected, (error) =>
      Effect.flatMap(errors.capture(Cause.fail(error)), (traceId) =>
        Effect.fail(new InternalError({ traceId }))
      )
    )
