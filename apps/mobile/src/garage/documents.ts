import type { Document } from './records'

export const DOCUMENT_KINDS = [
  'soat',
  'inspection',
  'vehicle-tax',
  'license',
  'insurance',
  'other',
] as const

export type DocumentKind = (typeof DOCUMENT_KINDS)[number]

export const documentKind = (slug: string): DocumentKind =>
  DOCUMENT_KINDS.find((known) => known === slug) ?? 'other'

const SOAT_REGIONS = new Set(['CO', 'PE', 'EC'])

export const requiredDocuments = (
  region: string | null
): readonly DocumentKind[] =>
  region === null || SOAT_REGIONS.has(region)
    ? ['soat', 'inspection']
    : ['insurance', 'inspection']

export const currentDocuments = (
  documents: readonly Document[]
): readonly Document[] => {
  const latest = documents.reduce((found, document) => {
    const key = `${document.data.kind}:${document.data.name ?? ''}`
    const previous = found.get(key)
    return previous !== undefined &&
      previous.data.expiresOn >= document.data.expiresOn
      ? found
      : found.set(key, document)
  }, new Map<string, Document>())
  return [...latest.values()].sort((a, b) =>
    a.data.expiresOn.localeCompare(b.data.expiresOn)
  )
}
