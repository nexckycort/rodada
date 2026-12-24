export const TIMELINE_DAYS = 30

export const dailyTimeline = <T>(
  now: Date,
  contentOn: (day: Date) => T,
  days = TIMELINE_DAYS
) =>
  Array.from({ length: days }, (_, index) => {
    const date =
      index === 0
        ? now
        : new Date(now.getFullYear(), now.getMonth(), now.getDate() + index)
    return { date, props: contentOn(date) }
  })
