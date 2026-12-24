import type { ClockRange } from '@rodada/core'

export type ClockWords = {
  readonly allDay: string
  readonly range: (from: string, to: string) => string
  readonly and: string
  readonly midnight: string
  readonly am: string
  readonly pm: string
}

export const hoursText = (windows: readonly ClockRange[], words: ClockWords) =>
  windows
    .map((window) =>
      window.from === '00:00' && window.to === '24:00'
        ? words.allDay
        : words.range(
            clockText(window.from, words),
            clockText(window.to, words)
          )
    )
    .join(words.and)

const clockText = (clock: string, words: ClockWords) => {
  if (clock === '24:00' || clock === '00:00') return words.midnight
  const hour = Number(clock.slice(0, 2))
  return `${hour % 12 === 0 ? 12 : hour % 12}:${clock.slice(3)} ${
    hour < 12 ? words.am : words.pm
  }`
}
