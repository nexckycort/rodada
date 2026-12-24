import type { ClockRange } from '@rodada/core'
import { carePlan, type CareItem, estimatedDueDate } from '../garage/care-plan'
import { DAY_MS, dayAt, isoDay } from '../garage/days'
import { currentDocuments } from '../garage/documents'
import type { Garage } from '../garage/records'

export type ReminderSettings = {
  readonly documents: boolean
  readonly services: boolean
  readonly odometer: boolean
}

export type ReminderSubject = {
  readonly bikeId: string
  readonly bikeName: string
  readonly odometerKm: number
  readonly garage: Garage
  readonly kmPerDay: number | null
}

export type NoticeItem =
  | {
      readonly type: 'document'
      readonly kind: string
      readonly name: string | null
      readonly daysLeft: number
    }
  | {
      readonly type: 'service'
      readonly kind: string
      readonly name: string | null
      readonly due: boolean
    }
  | { readonly type: 'odometer' }
  | {
      readonly type: 'pico-y-placa'
      readonly when: 'today' | 'tomorrow'
      readonly city: string
      readonly windows: readonly ClockRange[]
      readonly zoned: boolean
    }
  | {
      readonly type: 'pico-y-placa-unconfirmed'
      readonly when: 'today' | 'tomorrow'
      readonly city: string
    }
  | { readonly type: 'pico-y-placa-expiring'; readonly city: string }

export type Notice = {
  readonly id: string
  readonly at: Date
  readonly bikeId: string
  readonly bikeName: string
  readonly items: readonly NoticeItem[]
  readonly open?: 'pico-y-placa'
}

type Dated = { readonly at: Date; readonly item: NoticeItem }

const HOUR = 9

const DOCUMENT_DAYS = [30, 15, 7, 3, 1, 0]

const SATURDAY = 6

// iOS keeps only the 64 soonest local notifications of an app.
export const MAX_NOTICES = 60

export const planReminders = (
  subjects: readonly ReminderSubject[],
  settings: ReminderSettings,
  now: Date
): readonly Notice[] =>
  subjects
    .flatMap((subject) =>
      groupByDay(subject, [
        ...(settings.documents ? documentNotices(subject.garage, now) : []),
        ...(settings.services ? serviceNotices(subject, now) : []),
        ...(settings.odometer ? odometerNotices(subject, now) : []),
      ])
    )
    .filter((notice) => notice.at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_NOTICES)

const documentNotices = (garage: Garage, now: Date): readonly Dated[] =>
  currentDocuments(garage.documents).flatMap(({ data }) => {
    const expiry = dayAt(data.expiresOn, HOUR)
    const notice = (at: Date, daysLeft: number): Dated => ({
      at,
      item: { type: 'document', kind: data.kind, name: data.name, daysLeft },
    })
    if (expiry.getTime() <= now.getTime() && isoDay(now) !== data.expiresOn)
      return [notice(nextSaturday(now), -1)]
    return DOCUMENT_DAYS.map((days) => notice(shiftDays(expiry, -days), days))
  })

const serviceNotices = (
  subject: ReminderSubject,
  now: Date
): readonly Dated[] =>
  carePlan(subject.garage, subject.odometerKm, now).flatMap((item) => {
    if (item.status === 'unknown') return []
    if (item.status === 'due')
      return [{ at: nextSaturday(now), item: serviceItem(item, true) }]
    const due = estimatedDueDate(item, subject.kmPerDay, now)
    if (due === null)
      return item.status === 'soon'
        ? [{ at: nextSaturday(now), item: serviceItem(item, false) }]
        : []
    const dueAt = dayAt(isoDay(due), HOUR)
    return [
      { at: shiftDays(dueAt, -7), item: serviceItem(item, false) },
      { at: dueAt, item: serviceItem(item, true) },
    ]
  })

const serviceItem = (item: CareItem, due: boolean): NoticeItem => ({
  type: 'service',
  kind: item.kind,
  name: item.name,
  due,
})

const odometerNotices = (
  subject: ReminderSubject,
  now: Date
): readonly Dated[] => {
  if (subject.kmPerDay !== null) return []
  const followsKm = carePlan(subject.garage, subject.odometerKm, now).some(
    (item) => item.dueInKm !== null
  )
  if (!followsKm) return []
  return [
    {
      at: new Date(now.getFullYear(), now.getMonth() + 1, 1, HOUR),
      item: { type: 'odometer' },
    },
  ]
}

const nextSaturday = (now: Date) => {
  const today = dayAt(isoDay(now), HOUR)
  const wait = (SATURDAY - today.getDay() + 7) % 7
  const saturday = shiftDays(today, wait)
  return saturday.getTime() > now.getTime() ? saturday : shiftDays(saturday, 7)
}

const shiftDays = (date: Date, days: number) => {
  const shifted = new Date(date)
  shifted.setDate(shifted.getDate() + days)
  return shifted
}

const groupByDay = (
  subject: ReminderSubject,
  dated: readonly Dated[]
): readonly Notice[] => {
  const days = dated.reduce((groups, entry) => {
    const day = isoDay(entry.at)
    return groups.set(day, [...(groups.get(day) ?? []), entry])
  }, new Map<string, readonly Dated[]>())
  return [...days].flatMap(([day, entries]) => {
    const first = entries[0]
    return first === undefined
      ? []
      : [
          {
            id: `${subject.bikeId}:${day}`,
            at: first.at,
            bikeId: subject.bikeId,
            bikeName: subject.bikeName,
            items: entries.map((entry) => entry.item),
          },
        ]
  })
}

export const ridingPace = (
  distanceM: number,
  firstRideAt: number | null,
  now: number
) => {
  if (firstRideAt === null || distanceM <= 0) return null
  const days = Math.max(7, (now - firstRideAt) / DAY_MS)
  return distanceM / 1000 / days
}
