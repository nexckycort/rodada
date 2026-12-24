import type { DigitPeriod, DigitWeek } from '../model.ts'

export const CONSULTED_ON = '2026-12-24'

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

export const WEEKDAYS = [0, 1, 2, 3, 4]

export const weekdays = (
  monday: readonly number[],
  tuesday: readonly number[],
  wednesday: readonly number[],
  thursday: readonly number[],
  friday: readonly number[]
): DigitWeek => [monday, tuesday, wednesday, thursday, friday, [], []]

export const cityWide = (
  from: string,
  until: string,
  week: DigitWeek,
  hours: DigitPeriod['hours']
): DigitPeriod => ({ from, until, week, hours, group: null, area: null })

export const saturday = (
  day: string,
  digits: readonly number[],
  hours: DigitPeriod['hours']
) => cityWide(day, day, [[], [], [], [], [], digits, []], hours)
