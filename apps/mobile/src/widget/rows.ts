import type { Bike } from '@rodada/core'
import {
  type AttentionItem,
  bikeAttention,
  nextCare,
} from '../garage/attention'
import type { CareItem } from '../garage/care-plan'
import { dueText } from '../garage/due-text'
import { documentLabel, serviceLabel } from '../garage/labels'
import type { Garage } from '../garage/records'
import { locale, region, strings } from '../i18n/strings'
import { documentStatus, formatDay } from '../papers/legal-status'

type Tone = 'late' | 'soon' | 'calm'

export type WidgetRow = {
  readonly title: string
  readonly detail: string
  readonly tone: Tone
}

export const widgetRows = (
  bike: Bike,
  garage: Garage,
  today: Date
): readonly WidgetRow[] => [
  ...bikeAttention(bike, garage, today, region).items.map((entry) =>
    attentionRow(entry, today)
  ),
  ...nextCare(bike, garage, today).map(careRow),
]

const attentionRow = (entry: AttentionItem, today: Date): WidgetRow => {
  if (entry.type === 'care') return careRow(entry.item)
  if (entry.type === 'missing')
    return {
      title: documentLabel(entry.kind),
      detail: strings.widget.addDate,
      tone: 'calm',
    }
  const { kind, name, expiresOn } = entry.document.data
  const expired = documentStatus(expiresOn, today) === 'expired'
  return {
    title: documentLabel(kind, name),
    detail: `${expired ? strings.garage.documents.expired : strings.garage.documents.expires} ${formatDay(expiresOn, locale)}`,
    tone: expired ? 'late' : 'soon',
  }
}

const CARE_TONES: Record<CareItem['status'], Tone> = {
  due: 'late',
  soon: 'soon',
  ok: 'calm',
  unknown: 'calm',
}

const careRow = (item: CareItem): WidgetRow => ({
  title: serviceLabel(item.kind, item.name),
  detail: dueText(item),
  tone: CARE_TONES[item.status],
})
