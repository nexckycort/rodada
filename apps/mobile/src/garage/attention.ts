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
  readonly tone: 'unknown' | 'ok' | 'warning' | 'expired'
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
    tone: toneOf({
      urgent: urgent.length > 0,
      soon: soon.length > 0,
      unknown:
        missing.length > 0 || care.every((item) => item.status === 'unknown'),
    }),
  }
}

const toneOf = (found: {
  readonly urgent: boolean
  readonly soon: boolean
  readonly unknown: boolean
}) => {
  if (found.urgent) return 'expired'
  if (found.soon) return 'warning'
  return found.unknown ? 'unknown' : 'ok'
}

export const nextCare = (
  bike: Pick<Bike, 'odometerKm'>,
  garage: Garage,
  today: Date
) =>
  carePlan(garage, bike.odometerKm, today).filter(
    (item) => item.status === 'ok'
  )
