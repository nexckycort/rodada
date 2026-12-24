import type { Bike } from '@rodada/core'
import { documentStatus } from '../papers/legal-status'
import { type CareItem, carePlan } from './care-plan'
import { currentDocuments, requiredDocuments } from './documents'
import type { Document, Garage } from './records'

export type AttentionItem =
  | { readonly type: 'document'; readonly document: Document }
  | { readonly type: 'missing'; readonly kind: string }
  | { readonly type: 'care'; readonly item: CareItem }

export type Attention = {
  readonly items: readonly AttentionItem[]
  readonly tone: 'ok' | 'warning' | 'expired'
}

export const bikeAttention = (
  bike: Pick<Bike, 'odometerKm'>,
  garage: Garage,
  today: Date,
  region: string | null
): Attention => {
  const documents = currentDocuments(garage.documents)
  const withStatus = (status: 'expired' | 'expiring') =>
    documents
      .filter(
        (document) => documentStatus(document.data.expiresOn, today) === status
      )
      .map((document) => ({ type: 'document' as const, document }))
  const care = carePlan(garage, bike.odometerKm, today)
  const careWith = (status: 'due' | 'soon') =>
    care
      .filter((item) => item.status === status)
      .map((item) => ({ type: 'care' as const, item }))
  const urgent = [...withStatus('expired'), ...careWith('due')]
  const soon = [...withStatus('expiring'), ...careWith('soon')]
  const missing = requiredDocuments(region)
    .filter((kind) =>
      documents.every((document) => document.data.kind !== kind)
    )
    .map((kind) => ({ type: 'missing' as const, kind }))
  return {
    items: [...urgent, ...soon, ...missing],
    tone: urgent.length > 0 ? 'expired' : soon.length > 0 ? 'warning' : 'ok',
  }
}

export const nextCare = (
  bike: Pick<Bike, 'odometerKm'>,
  garage: Garage,
  today: Date
) =>
  carePlan(garage, bike.odometerKm, today).filter(
    (item) => item.status === 'ok'
  )
