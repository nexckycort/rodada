import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { EpochMillis } from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'
import { BikeNotFound } from '../bikes/contract.ts'

export const OwnerDocumentType = Schema.Literals([
  'cc',
  'ce',
  'nit',
  'passport',
  'ppt',
  'ti',
])
export type OwnerDocumentType = typeof OwnerDocumentType.Type

export const Owner = Schema.Struct({
  documentType: OwnerDocumentType,
  document: Schema.String.check(Schema.isPattern(/^[A-Za-z\d]{3,15}$/)),
})
export type Owner = typeof Owner.Type

const IsoDay = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/))
const Plate = Schema.String.check(Schema.isPattern(/^[A-Za-z\d]{5,6}$/))

export const BikeDocuments = Schema.Struct({
  plate: Schema.NullOr(Plate),
  owner: Schema.NullOr(Owner),
  soatExpiresOn: Schema.NullOr(IsoDay),
  inspectionExpiresOn: Schema.NullOr(IsoDay),
  checkedAt: Schema.NullOr(EpochMillis),
})
export type BikeDocuments = typeof BikeDocuments.Type

export const RefreshDocumentsInput = Schema.Struct({
  plate: Schema.optionalKey(Plate),
  owner: Schema.optionalKey(Owner),
})
export type RefreshDocumentsInput = typeof RefreshDocumentsInput.Type

export class DocumentsUnavailable extends Schema.TaggedError<DocumentsUnavailable>()(
  'DocumentsUnavailable',
  {},
  { httpApiStatus: 503 }
) {}

export class DocumentsRejected extends Schema.TaggedError<DocumentsRejected>()(
  'DocumentsRejected',
  { message: Schema.String },
  { httpApiStatus: 422 }
) {}

const BikeIdParams = { id: Schema.String }

export const DocumentsApi = HttpApiGroup.make('documents')
  .add(
    HttpApiEndpoint.get('get', '/api/bikes/:id/documents', {
      params: BikeIdParams,
      success: BikeDocuments,
      error: [BikeNotFound, DocumentsUnavailable],
    })
  )
  .add(
    HttpApiEndpoint.post('refresh', '/api/bikes/:id/documents/refresh', {
      params: BikeIdParams,
      payload: RefreshDocumentsInput,
      success: BikeDocuments,
      error: [BikeNotFound, DocumentsRejected, DocumentsUnavailable],
    })
  )
  .middleware(Authentication)
