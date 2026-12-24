import { addDays, isColombianHoliday, isWithin, weekdayOf } from './calendar.ts'
import type {
  CityNotice,
  ClockRange,
  LocalText,
  PicoYPlacaCity,
} from './model.ts'
import { plateDigit } from './plate.ts'

export type DayVerdict =
  | {
      readonly type: 'restricted'
      readonly windows: readonly ClockRange[]
      readonly areas: readonly LocalText[]
      readonly reasons: readonly LocalText[]
    }
  | {
      readonly type: 'free'
      readonly why: 'digits' | 'weekend' | 'holiday' | 'suspended'
      readonly reasons: readonly LocalText[]
    }
  | {
      readonly type: 'unconfirmed'
      readonly why: 'expired' | 'holiday' | 'doubt'
      readonly reasons: readonly LocalText[]
    }
  | { readonly type: 'exempt' | 'other' | 'no-plate' }

export type CityDay = {
  readonly day: string
  readonly digits: readonly number[]
  readonly verdict: DayVerdict
  readonly notices: readonly CityNotice[]
}

export type RiderPlate = {
  readonly plate: string | null
  readonly group: string | null
}

export const cityDay = (
  city: PicoYPlacaCity,
  rider: RiderPlate,
  day: string
): CityDay => {
  const verdict = digitVerdict(city, rider, day)
  const bans = city.bans.flatMap((ban) => {
    const window = clipToDay(ban, day)
    return window === null ? [] : [{ window, text: ban.text }]
  })
  return {
    day,
    digits:
      verdict.type === 'restricted' ||
      verdict.type === 'no-plate' ||
      (verdict.type === 'free' && verdict.why === 'digits')
        ? digitsOn(city, rider, day)
        : [],
    verdict:
      bans.length === 0
        ? verdict
        : {
            type: 'restricted',
            windows: mergeWindows([
              ...(verdict.type === 'restricted' ? verdict.windows : []),
              ...bans.map((ban) => ban.window),
            ]),
            areas: [],
            reasons: bans.map((ban) => ban.text),
          },
    notices: city.notices.filter((notice) => noticeApplies(notice, day)),
  }
}

export const isCityConfirmed = (city: PicoYPlacaCity, day: string) =>
  isWithin({ from: city.confirmedFrom, until: city.confirmedUntil }, day)

const digitVerdict = (
  city: PicoYPlacaCity,
  rider: RiderPlate,
  day: string
): DayVerdict => {
  if (!isCityConfirmed(city, day) || city.mode === 'unknown') return EXPIRED
  if (city.mode !== 'digits') return { type: city.mode }
  if (!city.periods.some((period) => isWithin(period, day))) return EXPIRED
  const periods = periodsOn(city, rider, day)
  if (periods.length === 0) return { type: 'free', why: 'weekend', reasons: [] }
  const holiday = isColombianHoliday(day)
  if (holiday && city.holidays === 'free')
    return { type: 'free', why: 'holiday', reasons: [] }
  const exception = city.exceptions.find((entry) => isWithin(entry, day))
  if (exception?.effect === 'free')
    return { type: 'free', why: 'suspended', reasons: [exception.text] }
  if (city.plateDigit !== 'first' && city.plateDigit !== 'last') return EXPIRED
  const digit = plateDigit(rider.plate, city.plateDigit)
  if (digit === null) return { type: 'no-plate' }
  const matching = periods.filter((period) =>
    period.week[weekdayOf(day)]?.includes(digit)
  )
  if (matching.length === 0) return { type: 'free', why: 'digits', reasons: [] }
  if (exception !== undefined)
    return { type: 'unconfirmed', why: 'doubt', reasons: [exception.text] }
  if (holiday && city.holidays !== 'applies')
    return { type: 'unconfirmed', why: 'holiday', reasons: [] }
  return {
    type: 'restricted',
    windows: mergeWindows(matching.flatMap((period) => period.hours)),
    areas: matching.flatMap((period) =>
      period.area === null ? [] : [period.area]
    ),
    reasons: [],
  }
}

const EXPIRED = { type: 'unconfirmed', why: 'expired', reasons: [] } as const

const periodsOn = (city: PicoYPlacaCity, rider: RiderPlate, day: string) => {
  const group =
    city.groups.find((entry) => entry.id === rider.group)?.id ?? null
  return city.periods.filter(
    (period) =>
      isWithin(period, day) &&
      (period.week[weekdayOf(day)] ?? []).length > 0 &&
      (group === null || period.group === null || period.group === group)
  )
}

const digitsOn = (city: PicoYPlacaCity, rider: RiderPlate, day: string) => [
  ...new Set(
    periodsOn(city, rider, day).flatMap(
      (period) => period.week[weekdayOf(day)] ?? []
    )
  ),
]

const noticeApplies = (notice: CityNotice, day: string) =>
  isWithin(notice, day) &&
  (isColombianHoliday(day)
    ? notice.onHolidays
    : notice.days.includes(weekdayOf(day)))

const clipToDay = (
  ban: { readonly from: string; readonly until: string },
  day: string
): ClockRange | null => {
  const start = `${day}T00:00`
  const end = `${addDays(day, 1)}T00:00`
  if (ban.until <= start || ban.from >= end) return null
  return {
    from: ban.from <= start ? '00:00' : ban.from.slice(11),
    to: ban.until >= end ? '24:00' : ban.until.slice(11),
  }
}

const mergeWindows = (windows: readonly ClockRange[]) =>
  [...windows]
    .sort((a, b) => a.from.localeCompare(b.from))
    .reduce<ClockRange[]>((merged, window) => {
      const last = merged.at(-1)
      if (last === undefined || window.from > last.to) {
        merged.push(window)
        return merged
      }
      merged[merged.length - 1] = {
        from: last.from,
        to: window.to > last.to ? window.to : last.to,
      }
      return merged
    }, [])
