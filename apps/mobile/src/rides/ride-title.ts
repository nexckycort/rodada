import { locale, strings } from '../i18n/strings'

const dateFormat = new Intl.DateTimeFormat(locale, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

const timeFormat = new Intl.DateTimeFormat(locale, {
  hour: 'numeric',
  minute: '2-digit',
})

export const formatRideDate = (timestamp: number) =>
  `${dateFormat.format(timestamp)} · ${timeFormat.format(timestamp)}`

export const rideTitle = (ride: { title: string | null; startedAt: number }) =>
  ride.title ??
  `${strings.rides.summary.untitled} · ${dateFormat.format(ride.startedAt)}`
