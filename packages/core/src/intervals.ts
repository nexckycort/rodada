import type { PauseInterval } from './model.ts'

export const unionIntervals = (intervals: readonly PauseInterval[]) =>
  [...intervals]
    .filter((interval) => interval.to > interval.from)
    .sort((a, b) => a.from - b.from)
    .reduce<PauseInterval[]>((merged, interval) => {
      const last = merged[merged.length - 1]
      if (last !== undefined && interval.from <= last.to) {
        merged[merged.length - 1] = {
          from: last.from,
          to: Math.max(last.to, interval.to),
        }
        return merged
      }
      merged.push(interval)
      return merged
    }, [])

export const intervalCursor = (intervals: readonly PauseInterval[]) => {
  const position = { index: 0 }
  return (t: number) => {
    while ((intervals[position.index]?.to ?? Infinity) < t) position.index++
    const current = intervals[position.index]
    return current !== undefined && current.from <= t ? current : null
  }
}
