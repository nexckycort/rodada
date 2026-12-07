import type { DetectedStop, PauseInterval } from '@rodada/core'

export type StoredStop = {
  readonly id: string
  readonly startedAt: number
  readonly endedAt: number
  readonly labeled: boolean
}

export type StopPlan = {
  readonly upserts: readonly {
    readonly id: string
    readonly stop: DetectedStop
  }[]
  readonly deletes: readonly string[]
}

export const planStops = (
  detected: readonly DetectedStop[],
  existing: readonly StoredStop[],
  newId: () => string
): StopPlan => {
  const matched = detected.reduce<{
    upserts: { id: string; stop: DetectedStop }[]
    used: Set<string>
  }>(
    (acc, stop) => {
      const match = bestMatch(stop, existing, acc.used)
      if (match) acc.used.add(match.id)
      acc.upserts.push({ id: match?.id ?? newId(), stop })
      return acc
    },
    { upserts: [], used: new Set() }
  )
  return {
    upserts: matched.upserts,
    deletes: existing
      .filter((stop) => !matched.used.has(stop.id) && !stop.labeled)
      .map((stop) => stop.id),
  }
}

const bestMatch = (
  stop: DetectedStop,
  existing: readonly StoredStop[],
  used: ReadonlySet<string>
) =>
  existing
    .filter((candidate) => !used.has(candidate.id))
    .map((candidate) => ({ candidate, overlap: overlapMs(stop, candidate) }))
    .filter((entry) => entry.overlap > 0)
    .reduce<{ candidate: StoredStop; overlap: number } | null>(
      (best, entry) => (best && best.overlap >= entry.overlap ? best : entry),
      null
    )?.candidate

const overlapMs = (stop: DetectedStop, candidate: StoredStop) =>
  Math.min(stop.endedAt, candidate.endedAt) -
  Math.max(stop.startedAt, candidate.startedAt)

export const insideCrop = (
  stop: { readonly startedAt: number; readonly endedAt: number },
  crop: PauseInterval | null
) => crop === null || (stop.endedAt >= crop.from && stop.startedAt <= crop.to)
