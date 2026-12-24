const DAY_MS = 86_400_000

const BOGOTA_OFFSET_MS = -5 * 3_600_000

const toUtc = (day: string) => Date.parse(`${day}T00:00:00Z`)

const toDay = (utc: number) => new Date(utc).toISOString().slice(0, 10)

export const addDays = (day: string, days: number) =>
  toDay(toUtc(day) + days * DAY_MS)

export const weekdayOf = (day: string) =>
  (new Date(toUtc(day)).getUTCDay() + 6) % 7

export const bogotaDay = (now: Date) => toDay(now.getTime() + BOGOTA_OFFSET_MS)

export const bogotaClock = (now: Date) =>
  new Date(now.getTime() + BOGOTA_OFFSET_MS).toISOString().slice(11, 16)

export const bogotaInstant = (day: string, clock: string) =>
  new Date(`${day}T${clock}:00-05:00`)

export const isWithin = (
  range: { readonly from: string; readonly until: string },
  day: string
) => range.from <= day && day <= range.until

export const isColombianHoliday = (day: string) =>
  colombianHolidays(Number(day.slice(0, 4))).includes(day)

export const colombianHolidays = (year: number): readonly string[] => {
  const known = holidaysByYear.get(year)
  if (known !== undefined) return known
  const easter = easterSunday(year)
  const holidays = [
    ...FIXED.map((date) => `${year}-${date}`),
    ...MOVED.filter((holiday) => year >= holiday.since).map((holiday) =>
      nextMonday(`${year}-${holiday.date}`)
    ),
    ...EASTER_OFFSETS.map((days) => addDays(easter, days)),
  ].sort()
  holidaysByYear.set(year, holidays)
  return holidays
}

const holidaysByYear = new Map<number, readonly string[]>()

const FIXED = ['01-01', '05-01', '07-20', '08-07', '12-08', '12-25']

const LEY_51 = 1984

const LEY_2578 = 2026

const MOVED = [
  { date: '01-06', since: LEY_51 },
  { date: '03-19', since: LEY_51 },
  { date: '06-29', since: LEY_51 },
  { date: '07-09', since: LEY_2578 },
  { date: '08-15', since: LEY_51 },
  { date: '10-12', since: LEY_51 },
  { date: '11-01', since: LEY_51 },
  { date: '11-11', since: LEY_51 },
]

const EASTER_OFFSETS = [-3, -2, 43, 64, 71]

const nextMonday = (day: string) => addDays(day, (7 - weekdayOf(day)) % 7)

const easterSunday = (year: number) => {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = b - Math.floor(b / 4) - Math.floor((8 * b + 13) / 25)
  const h = (19 * a + d + 15) % 30
  const m = Math.floor((a + 11 * h) / 319)
  const j = 2 * (b % 4) + 2 * Math.floor(c / 4) - (c % 4)
  const l = (j - h + m + 32) % 7
  const month = Math.floor((h - m + l + 90) / 25)
  const day = (h - m + l + month + 19) % 32
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
