import { formatNumber } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import type { CareInterval, CareItem } from './care-plan'

const DAYS_PER_MONTH = 30

export const kmText = (km: number) =>
  `${formatNumber(Math.abs(km), locale)} ${strings.garage.km}`

export const spanText = (days: number) => {
  const span = Math.abs(days)
  if (span < DAYS_PER_MONTH * 2)
    return `${span} ${span === 1 ? strings.garage.day : strings.garage.days}`
  return `${Math.round(span / DAYS_PER_MONTH)} ${strings.garage.months}`
}

export const dueText = (item: CareItem) => {
  if (item.status === 'unknown') return strings.garage.registerLast
  const km = item.dueInKm
  const days = item.dueInDays
  const late = [
    ...(km !== null && km <= 0 ? [kmText(km)] : []),
    ...(days !== null && days < 0 ? [spanText(days)] : []),
  ]
  if (late.length > 0)
    return `${strings.garage.overdue} ${late.join(` ${strings.garage.or} `)}`
  if (days === 0) return strings.garage.today
  const left = [
    ...(km !== null ? [kmText(km)] : []),
    ...(days !== null ? [spanText(days)] : []),
  ]
  return `${strings.garage.in} ${left.join(` ${strings.garage.or} `)}`
}

export const intervalText = (interval: CareInterval) =>
  `${strings.garage.every} ${[
    ...(interval.everyKm !== null ? [kmText(interval.everyKm)] : []),
    ...(interval.everyMonths !== null
      ? [
          `${interval.everyMonths} ${interval.everyMonths === 1 ? strings.garage.month : strings.garage.months}`,
        ]
      : []),
  ].join(` ${strings.garage.or} `)}`
