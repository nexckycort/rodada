import { strings } from '../i18n/strings'
import type { CostCategory } from './costs'
import { documentKind } from './documents'

const serviceNames: Record<string, string | undefined> =
  strings.garage.care.kinds

export const serviceLabel = (kind: string, name: string | null = null) =>
  name ?? serviceNames[kind] ?? strings.garage.care.kinds.other

export const documentLabel = (kind: string, name: string | null = null) =>
  name ?? strings.garage.documents.kinds[documentKind(kind)]

export const categoryLabel = (category: CostCategory) =>
  strings.garage.costs.categories[category]
