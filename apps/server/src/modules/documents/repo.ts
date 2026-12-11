import { BikeDocuments, type Owner } from '@rodada/contracts'
import { Context, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

export type Identity = {
  readonly plate: string
  readonly owner: Owner
}

export type RuntDates = {
  readonly soatExpiresOn: string | null
  readonly inspectionExpiresOn: string | null
}

const Row = Schema.Struct({ documents: BikeDocuments })

export class DocumentsRepo extends Context.Service<DocumentsRepo>()(
  '@rodada/server/modules/documents/DocumentsRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      return {
        find: Effect.fn('DocumentsRepo.find')(function* (
          userId: string,
          bikeId: string
        ) {
          const row = Option.getOrNull(
            yield* SqlSchema.findOneOption({
              Request: Schema.Void,
              Result: Row,
              execute: () => sql`
              SELECT json_build_object(
                'plate', d.plate,
                'owner', CASE
                  WHEN d.bike_id IS NULL THEN NULL
                  ELSE json_build_object(
                    'documentType', d.owner_document_type,
                    'document', d.owner_document
                  )
                END,
                'soatExpiresOn', to_char(d.soat_expires_on, 'YYYY-MM-DD'),
                'inspectionExpiresOn', to_char(d.inspection_expires_on, 'YYYY-MM-DD'),
                'checkedAt', CASE
                  WHEN d.checked_at IS NULL THEN NULL
                  ELSE epoch_ms(d.checked_at)
                END
              ) AS documents
              FROM bikes b
              LEFT JOIN bike_documents d ON d.bike_id = b.id
              WHERE b.id = ${bikeId} AND b.user_id = ${userId}
            `,
            })(undefined)
          )
          return row === null ? null : row.documents
        }, unexpected),

        saveIdentity: Effect.fn('DocumentsRepo.saveIdentity')(function* (
          userId: string,
          bikeId: string,
          identity: Identity
        ) {
          yield* sql`
          INSERT INTO bike_documents (bike_id, plate, owner_document_type, owner_document)
          SELECT ${bikeId}, ${identity.plate}, ${identity.owner.documentType}, ${identity.owner.document}
          WHERE EXISTS (
            SELECT 1 FROM bikes WHERE id = ${bikeId} AND user_id = ${userId}
          )
          ON CONFLICT (bike_id) DO UPDATE
          SET plate = EXCLUDED.plate,
            owner_document_type = EXCLUDED.owner_document_type,
            owner_document = EXCLUDED.owner_document
        `
        }, unexpected),

        saveDates: Effect.fn('DocumentsRepo.saveDates')(function* (
          userId: string,
          bikeId: string,
          dates: RuntDates
        ) {
          yield* sql`
          UPDATE bike_documents d
          SET soat_expires_on = ${dates.soatExpiresOn},
            inspection_expires_on = ${dates.inspectionExpiresOn},
            checked_at = now()
          FROM bikes b
          WHERE d.bike_id = b.id AND b.user_id = ${userId} AND d.bike_id = ${bikeId}
        `
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(DocumentsRepo, DocumentsRepo.make)
}
