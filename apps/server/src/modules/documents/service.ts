import {
  BikeDocuments,
  BikeNotFound,
  DocumentsRejected,
  DocumentsUnavailable,
  type OwnerDocumentType,
  type RefreshDocumentsInput,
} from '@rodada/contracts'
import { Context, Effect, Layer } from 'effect'
import { DocumentsRepo } from './repo.ts'
import { Runt, type RuntDown, type RuntRefused } from './runt.ts'

const RUNT_DOCUMENT_TYPES: Record<OwnerDocumentType, string> = {
  cc: 'C',
  ce: 'E',
  nit: 'N',
  passport: 'P',
  ppt: 'Y',
  ti: 'T',
}

export class Documents extends Context.Service<Documents>()(
  '@rodada/server/modules/documents/Documents',
  {
    make: Effect.gen(function* () {
      const repo = yield* DocumentsRepo
      const runt = yield* Runt

      return {
        get: Effect.fn('Documents.get')(function* (
          userId: string,
          bikeId: string
        ) {
          const found = yield* repo.find(userId, bikeId)
          if (found === null) return yield* new BikeNotFound()
          return found
        }),

        refresh: Effect.fn('Documents.refresh')(function* (
          userId: string,
          bikeId: string,
          input: RefreshDocumentsInput
        ) {
          const stored = yield* repo.find(userId, bikeId)
          if (stored === null) return yield* new BikeNotFound()
          const plate = (input.plate ?? stored.plate)?.toUpperCase()
          const owner = input.owner ?? stored.owner
          if (plate === undefined || plate === null) {
            return yield* new DocumentsRejected({
              message: 'Ingresa la placa de tu moto.',
            })
          }
          if (owner === null) {
            return yield* new DocumentsRejected({
              message: 'Ingresa el documento del propietario.',
            })
          }
          yield* repo.saveIdentity(userId, bikeId, { plate, owner })
          const dates = yield* runt
            .documents({
              plate,
              documentType: RUNT_DOCUMENT_TYPES[owner.documentType],
              document: owner.document,
            })
            .pipe(mapRuntFailures)
          yield* repo.saveDates(userId, bikeId, dates)
          return {
            plate,
            owner,
            soatExpiresOn: dates.soatExpiresOn,
            inspectionExpiresOn: dates.inspectionExpiresOn,
            checkedAt: Date.now(),
          } satisfies BikeDocuments
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Documents, Documents.make).pipe(
    Layer.provide(DocumentsRepo.layer)
  )
}

const mapRuntFailures = <A, R>(
  effect: Effect.Effect<A, RuntDown | RuntRefused, R>
): Effect.Effect<A, DocumentsRejected | DocumentsUnavailable, R> =>
  effect.pipe(
    Effect.catchTag('RuntRefused', (error: RuntRefused) =>
      Effect.fail(new DocumentsRejected({ message: error.message }))
    ),
    Effect.catchTag('RuntDown', (error: RuntDown) =>
      Effect.logWarning('RUNT query failed', error).pipe(
        Effect.andThen(Effect.fail(new DocumentsUnavailable()))
      )
    )
  )
