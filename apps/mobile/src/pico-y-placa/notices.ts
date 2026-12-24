import {
  addDays,
  bogotaDay,
  bogotaInstant,
  type CityDay,
  cityDay,
  type ClockRange,
  type PicoYPlacaCity,
} from '@rodada/core'
import { MAX_NOTICES, type Notice, type NoticeItem } from '../reminders/plan'

export type PicoYPlacaPlan = {
  readonly bike: {
    readonly id: string
    readonly name: string
    readonly plate: string | null
  }
  readonly cities: readonly PicoYPlacaCity[]
  readonly groups: Readonly<Record<string, string>>
  readonly evening: boolean
  readonly morning: boolean
}

const HORIZON_DAYS = 14

const MAX_PICO_NOTICES = 20

const EVENING = '19:00'

const LATEST_NIGHT_START = '05:00'

const EARLY_START = '06:00'

export const picoYPlacaNotices = (
  plan: PicoYPlacaPlan,
  now: Date
): readonly Notice[] => {
  const today = bogotaDay(now)
  return Array.from({ length: HORIZON_DAYS + 1 }, (_, days) =>
    addDays(today, days)
  )
    .flatMap((day) => dayNotices(plan, day))
    .filter((notice) => notice.at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_PICO_NOTICES)
}

export const mergeNotices = (
  pico: readonly Notice[],
  reminders: readonly Notice[]
): readonly Notice[] =>
  [...pico, ...reminders.slice(0, MAX_NOTICES - pico.length)].sort(
    (a, b) => a.at.getTime() - b.at.getTime()
  )

const dayNotices = (plan: PicoYPlacaPlan, day: string): readonly Notice[] => {
  const cities = plan.cities.map((city) => ({
    name: city.name,
    status: cityDay(
      city,
      { plate: plan.bike.plate, group: plan.groups[city.id] ?? null },
      day
    ),
  }))
  const expiring = plan.cities
    .filter((city) => city.mode === 'digits' && city.confirmedUntil === day)
    .map((city) => ({
      type: 'pico-y-placa-expiring' as const,
      city: city.name,
    }))
  const evening = cities.flatMap(({ name, status }) =>
    itemOf(name, status, 'tomorrow')
  )
  const morning = cities.flatMap(({ name, status }) => {
    const at = morningClock(status)
    return at === null
      ? []
      : itemOf(name, status, 'today').map((item) => ({ at, item }))
  })
  const firstMorning = morning.map((entry) => entry.at).sort()[0]
  return [
    ...(plan.evening && evening.length > 0
      ? [notice(plan, addDays(day, -1), EVENING, 'evening', evening)]
      : []),
    ...(plan.morning && firstMorning !== undefined
      ? [
          notice(
            plan,
            day,
            firstMorning,
            'morning',
            morning.map((entry) => entry.item)
          ),
        ]
      : []),
    ...((plan.evening || plan.morning) && expiring.length > 0
      ? [notice(plan, day, EVENING, 'expiring', expiring)]
      : []),
  ]
}

const notice = (
  plan: PicoYPlacaPlan,
  day: string,
  clock: string,
  kind: string,
  items: readonly NoticeItem[]
): Notice => ({
  id: `pico-y-placa:${kind}:${day}`,
  at: bogotaInstant(day, clock),
  bikeId: plan.bike.id,
  bikeName: plan.bike.name,
  items,
  open: 'pico-y-placa',
})

const itemOf = (
  city: string,
  status: CityDay,
  when: 'today' | 'tomorrow'
): readonly NoticeItem[] => {
  const verdict = status.verdict
  if (verdict.type === 'restricted')
    return [
      {
        type: 'pico-y-placa',
        when,
        city,
        windows: verdict.windows,
        zoned: verdict.areas.length > 0,
      },
    ]
  return verdict.type === 'unconfirmed' && verdict.why !== 'expired'
    ? [{ type: 'pico-y-placa-unconfirmed', when, city }]
    : []
}

const morningClock = (status: CityDay) => {
  if (status.verdict.type !== 'restricted') return EARLY_START
  const window = status.verdict.windows.find(
    (candidate) => candidate.to > EARLY_START
  )
  return window === undefined ? null : beforeStart(window)
}

const beforeStart = (window: ClockRange) => {
  if (window.from < LATEST_NIGHT_START) return EARLY_START
  const minutes =
    Number(window.from.slice(0, 2)) * 60 + Number(window.from.slice(3)) - 30
  return [Math.floor(minutes / 60), minutes % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}
