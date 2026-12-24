import { describe, expect, test } from 'bun:test'
import { addDays, weekdayOf } from './calendar.ts'
import { PICO_Y_PLACA_RULES } from './rules.ts'
import { cityDay } from './status.ts'

const CLOCK = /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/

describe('PICO_Y_PLACA_RULES', () => {
  test('has unique cities', () => {
    const ids = PICO_Y_PLACA_RULES.cities.map((city) => city.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test.each(PICO_Y_PLACA_RULES.cities.map((city) => [city.id, city] as const))(
    '%s cites its sources and has well formed dates',
    (_, city) => {
      const sourceIds = city.sources.map((source) => source.id)
      const cited = [...city.exceptions, ...city.bans, ...city.notices]
      expect(sourceIds.length).toBeGreaterThan(0)
      expect(new Set(sourceIds).size).toBe(sourceIds.length)
      expect(
        city.sources.every((source) => source.url.startsWith('https://'))
      ).toBe(true)
      expect(cited.every((entry) => sourceIds.includes(entry.sourceId))).toBe(
        true
      )
      expect(
        [city.periods, city.exceptions, city.bans, city.notices]
          .flat()
          .every((entry) => entry.from <= entry.until)
      ).toBe(true)
      expect(city.confirmedFrom <= city.confirmedUntil).toBe(true)
      expect(city.consultedOn <= PICO_Y_PLACA_RULES.updatedOn).toBe(true)
      expect(city.mode === 'digits').toBe(city.plateDigit !== null)
      expect(city.periods.every((period) => period.week.length === 7)).toBe(
        true
      )
      expect(
        city.periods
          .flatMap((period) => period.hours)
          .every(
            (range) =>
              CLOCK.test(range.from) &&
              CLOCK.test(range.to) &&
              range.from < range.to
          )
      ).toBe(true)
    }
  )

  test.each(
    PICO_Y_PLACA_RULES.cities
      .filter((city) => city.periods.length > 0)
      .map((city) => [city.id, city] as const)
  )('%s covers every confirmed day and every digit in a week', (_, city) => {
    const days = daysBetween(city.confirmedFrom, city.confirmedUntil)
    const uncovered = days.filter(
      (day) =>
        !city.periods.some(
          (period) => period.from <= day && day <= period.until
        )
    )
    expect(uncovered).toEqual([])
    const monday = days.find((day) => weekdayOf(day) === 0)
    if (monday === undefined || !days.includes(addDays(monday, 4))) return
    const digits = [0, 1, 2, 3, 4].flatMap(
      (day) =>
        city.periods.find(
          (period) =>
            period.from <= monday &&
            monday <= period.until &&
            (period.week[day] ?? []).length > 0
        )?.week[day] ?? []
    )
    expect(new Set(digits).size).toBe(10)
  })

  test('answers any day for any city without failing', () => {
    const types = PICO_Y_PLACA_RULES.cities.flatMap((city) =>
      daysBetween('2026-12-20', '2027-04-01').map(
        (day) => cityDay(city, { plate: 'ABC12D', group: null }, day).verdict
      )
    )
    expect(types.length).toBeGreaterThan(0)
  })
})

const daysBetween = (from: string, until: string): readonly string[] =>
  from > until ? [] : [from, ...daysBetween(addDays(from, 1), until)]
