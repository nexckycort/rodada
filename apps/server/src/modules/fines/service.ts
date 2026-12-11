import {
  BikeNotFound,
  Fine,
  type FinesSummary,
  InvalidCursor,
  type PageQuery,
  FinesUnavailable,
  PlateRequired,
} from '@rodada/contracts'
import { Context, DateTime, Effect, Layer, Schema } from 'effect'
import {
  DEFAULT_LIMIT,
  decodeCursor,
  encodeCursor,
} from '../../infrastructure/http/pagination.ts'
import { FinesRepo, type StoredStatement } from './repo.ts'
import { type SimitDown, Simit, type SimitFine } from './simit.ts'

const Position = Schema.Struct({ id: Schema.String })

export class Fines extends Context.Service<Fines>()(
  '@rodada/server/modules/fines/Fines',
  {
    make: Effect.gen(function* () {
      const repo = yield* FinesRepo
      const simit = yield* Simit

      const empty: FinesSummary = {
        count: 0,
        total: 0,
        overdueCount: 0,
        overdueTotal: 0,
        checkedAt: null,
      }

      return {
        summary: Effect.fn('Fines.summary')(function* (
          userId: string,
          bikeId: string
        ) {
          const found = yield* repo.find(userId, bikeId)
          if (!found.exists) return yield* new BikeNotFound()
          return found.statement === null ? empty : toSummary(found.statement)
        }),

        list: Effect.fn('Fines.list')(function* (
          userId: string,
          bikeId: string,
          query: PageQuery
        ) {
          const found = yield* repo.find(userId, bikeId)
          if (!found.exists) return yield* new BikeNotFound()
          if (found.statement === null) return { data: [], nextCursor: null }
          return yield* paginate(
            found.statement.fines.toSorted(overdueThenNewest),
            query
          )
        }),

        refresh: Effect.fn('Fines.refresh')(function* (
          userId: string,
          bikeId: string
        ) {
          const identity = yield* repo.plate(userId, bikeId)
          if (!identity.exists) return yield* new BikeNotFound()
          if (identity.plate === null) return yield* new PlateRequired()
          const plate = identity.plate
          const found = yield* simit.statement(plate).pipe(mapSimitFailures)
          const stored: StoredStatement = {
            plate,
            fines: found.fines.map(toFine),
            total: found.total,
            checkedAt: DateTime.toEpochMillis(found.checkedAt),
          }
          yield* repo.write(userId, bikeId, stored)
          return toSummary(stored)
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Fines, Fines.make).pipe(
    Layer.provide(FinesRepo.layer)
  )
}

const paginate = Effect.fn('Fines.paginate')(function* (
  fines: readonly Fine[],
  query: PageQuery
) {
  const limit = query.limit ?? DEFAULT_LIMIT
  const start =
    query.cursor === undefined
      ? 0
      : yield* Effect.flatMap(
          decodeCursor(Position, query.cursor),
          (position) => {
            const index = fines.findIndex((fine) => fine.id === position.id)
            return index === -1
              ? Effect.fail(new InvalidCursor())
              : Effect.succeed(index + 1)
          }
        )
  const data = fines.slice(start, start + limit)
  const last = data.at(-1)
  const nextCursor =
    last !== undefined && start + limit < fines.length
      ? encodeCursor(Position, { id: last.id })
      : null
  return { data, nextCursor }
})

const toSummary = (found: StoredStatement): FinesSummary => {
  const overdue = found.fines.filter((fine) => fine.overdue)
  return {
    count: found.fines.length,
    total: found.total,
    overdueCount: overdue.length,
    overdueTotal: overdue.reduce((sum, fine) => sum + fine.amount, 0),
    checkedAt: found.checkedAt,
  }
}

const toFine = (fine: SimitFine): Fine => ({
  id: [fine.numeroComparendo, fine.numeroResolucion].filter(Boolean).join('-'),
  kind: fine.comparendo === false ? 'penalty' : 'ticket',
  status: (fine.estadoComparendo ?? fine.estadoCartera)?.trim() || null,
  overdue:
    Boolean(fine.nroCoactivo?.trim()) ||
    /coactivo/i.test(fine.estadoCartera ?? ''),
  amount: fine.valorPagar ?? 0,
  issuedOn: isoDate(fine.fechaComparendo),
  authority: fine.organismoTransito?.trim() || null,
  infractions: (fine.infracciones ?? []).map((infraction) => ({
    code: String(infraction.codigoInfraccion ?? '').trim(),
    description: infraction.descripcionInfraccion?.trim() ?? '',
  })),
})

const isoDate = (simitDate: string | null | undefined) => {
  const match = simitDate?.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null
}

const overdueThenNewest = (a: Fine, b: Fine) =>
  Number(b.overdue) - Number(a.overdue) ||
  (b.issuedOn ?? '').localeCompare(a.issuedOn ?? '')

const mapSimitFailures = <A, R>(
  effect: Effect.Effect<A, SimitDown, R>
): Effect.Effect<A, FinesUnavailable, R> =>
  effect.pipe(
    Effect.catchTag('SimitDown', (error: SimitDown) =>
      Effect.logWarning('SIMIT statement failed', error).pipe(
        Effect.andThen(Effect.fail(new FinesUnavailable()))
      )
    )
  )
