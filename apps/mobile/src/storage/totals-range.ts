export type TotalsRange = 'week' | 'month' | 'year' | 'all'

export const rangeStart = (range: TotalsRange, now: Date) => {
  if (range === 'all') return 0
  if (range === 'year') return new Date(now.getFullYear(), 0, 1).getTime()
  if (range === 'month')
    return new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - ((now.getDay() + 6) % 7)
  ).getTime()
}
