export type DocumentStatus = 'valid' | 'expiring' | 'expired'

export const EXPIRING_SOON_DAYS = 30

export const daysUntil = (expiresOn: string, today: Date) =>
  Math.ceil(
    (Date.parse(`${expiresOn}T00:00:00`) - startOfDay(today).getTime()) /
      86_400_000
  )

export const documentStatus = (
  expiresOn: string | null,
  today: Date
): DocumentStatus | null => {
  if (expiresOn === null) return null
  const days = daysUntil(expiresOn, today)
  if (days < 0) return 'expired'
  if (days <= EXPIRING_SOON_DAYS) return 'expiring'
  return 'valid'
}

const dayFormat = new Map<string, Intl.DateTimeFormat>()

export const formatDay = (isoDay: string, locale: string) => {
  const cached = dayFormat.get(locale)
  const format =
    cached ??
    dayFormat
      .set(
        locale,
        new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      )
      .get(locale)!
  return format.format(Date.parse(`${isoDay}T12:00:00`))
}

const checkedFormat = new Map<string, Intl.DateTimeFormat>()

export const formatCheckedAt = (epoch: number, locale: string) => {
  const cached = checkedFormat.get(locale)
  const format =
    cached ??
    checkedFormat
      .set(
        locale,
        new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      )
      .get(locale)!
  return format.format(epoch)
}

const startOfDay = (date: Date) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}
