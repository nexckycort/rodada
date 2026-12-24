import type { DayVerdict, LocalText } from '@rodada/core'
import type { BadgeTone } from '../garage/status-badge'
import { language, strings } from '../i18n/strings'
import type { NoticeItem } from '../reminders/plan'
import { hoursText } from './clock'

const text = strings.picoYPlaca

export type When = 'today' | 'tomorrow'

export const localText = (value: LocalText) => value[language]

export const VERDICT_TONES: Record<DayVerdict['type'], BadgeTone> = {
  restricted: 'expired',
  free: 'ok',
  exempt: 'ok',
  other: 'warning',
  unconfirmed: 'unknown',
  'no-plate': 'unknown',
}

export const verdictText = (verdict: DayVerdict, when: When) => {
  if (verdict.type === 'restricted')
    return (verdict.areas.length > 0 ? text.restrictedZone : text.restricted)(
      when,
      hoursText(verdict.windows, text)
    )
  if (verdict.type === 'free')
    return {
      digits: text.free,
      weekend: text.weekend,
      holiday: text.holiday,
      suspended: text.suspended,
    }[verdict.why](when)
  if (verdict.type === 'unconfirmed')
    return verdict.why === 'holiday'
      ? text.unconfirmedHoliday(when)
      : text.unconfirmed(when)
  return { exempt: text.exempt, other: text.other, 'no-plate': text.noPlate }[
    verdict.type
  ]
}

export const verdictReasons = (verdict: DayVerdict) =>
  'reasons' in verdict ? verdict.reasons.map(localText) : []

export const picoNoticeText = (
  item: Extract<NoticeItem, { type: `pico-y-placa${string}` }>
) => {
  if (item.type === 'pico-y-placa-expiring')
    return text.reminders.expiring(item.city)
  if (item.type === 'pico-y-placa-unconfirmed')
    return text.reminders.unconfirmed(item.when, item.city)
  return (
    item.zoned ? text.reminders.restrictedZone : text.reminders.restricted
  )(item.when, item.city, hoursText(item.windows, text))
}
