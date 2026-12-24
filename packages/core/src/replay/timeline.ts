import { REPLAY_TUNING } from './tuning.ts'

export type HoldCandidate = {
  readonly id: string
  readonly at: number
  readonly durationS: number
  readonly hasPhoto: boolean
  readonly named: boolean
}

export type Hold = {
  readonly id: string
  readonly at: number
  readonly startS: number
  readonly holdS: number
}

export const travelSeconds = (lengthM: number) =>
  Math.max(
    REPLAY_TUNING.minTravelS,
    Math.min(
      REPLAY_TUNING.maxTravelS,
      REPLAY_TUNING.travelBaseS +
        REPLAY_TUNING.travelPerDoublingS *
          Math.log2(1 + lengthM / REPLAY_TUNING.travelReferenceM)
    )
  )

export const buildTimeline = (
  lengthM: number,
  candidates: readonly HoldCandidate[]
) => {
  const held = pickHolds(candidates)
  const travelS = travelSeconds(lengthM)
  const ends = [...held.map((stop) => stop.at), lengthM]
  const freeS = travelS - REPLAY_TUNING.legMinS * ends.length
  const clock = { s: REPLAY_TUNING.introS, at: 0 }
  const holds: Hold[] = []
  const legs = ends.map((end, index) => {
    const leg = {
      from: clock.at,
      to: end,
      startS: clock.s,
      travelS:
        REPLAY_TUNING.legMinS + (freeS * Math.max(0, end - clock.at)) / lengthM,
    }
    clock.s += leg.travelS
    clock.at = end
    const stop = held[index]
    if (stop) {
      const holdS = holdSeconds(stop)
      holds.push({ id: stop.id, at: stop.at, startS: clock.s, holdS })
      clock.s += holdS
    }
    return leg
  })
  const positionAt = (s: number) => {
    const leg = legs.findLast((item) => item.startS <= s)
    if (!leg) return 0
    return leg.from + (leg.to - leg.from) * eased(s - leg.startS, leg.travelS)
  }
  return {
    holds,
    travelS,
    rideEndS: clock.s,
    durationS: clock.s + REPLAY_TUNING.outroS,
    positionAt,
    holdAt: (s: number) =>
      holds.find((hold) => s >= hold.startS && s < hold.startS + hold.holdS) ??
      null,
  }
}

const holdSeconds = (stop: HoldCandidate) =>
  stop.hasPhoto ? REPLAY_TUNING.photoHoldS : REPLAY_TUNING.plainHoldS

const pickHolds = (candidates: readonly HoldCandidate[]) => {
  const budget = { left: REPLAY_TUNING.maxHoldS }
  return [...candidates]
    .sort(
      (a, b) =>
        Number(b.hasPhoto) - Number(a.hasPhoto) ||
        Number(b.named) - Number(a.named) ||
        b.durationS - a.durationS
    )
    .filter((stop) => {
      if (holdSeconds(stop) > budget.left) return false
      budget.left -= holdSeconds(stop)
      return true
    })
    .sort((a, b) => a.at - b.at)
}

const eased = (elapsedS: number, totalS: number) => {
  const s = Math.max(0, Math.min(totalS, elapsedS))
  const ramp = Math.min(REPLAY_TUNING.legRampS, totalS / 2)
  const peak = 1 / (totalS - ramp)
  if (s < ramp) return (peak * s * s) / (2 * ramp)
  if (s > totalS - ramp) return 1 - (peak * (totalS - s) ** 2) / (2 * ramp)
  return peak * (s - ramp / 2)
}
