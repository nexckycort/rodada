import {
  bearingDeg,
  type GpsSample,
  pointAt,
  type RouteLine,
} from '@rodada/core'

export const TEST_SPEED_MPS = 15

const LOOK_AHEAD_M = 5

export const testSample = (
  line: RouteLine,
  alongM: number,
  now: number
): GpsSample | null => {
  const here = pointAt(line, Math.min(alongM, line.lengthM))
  const ahead = pointAt(line, Math.min(alongM + LOOK_AHEAD_M, line.lengthM))
  if (here === null || ahead === null) return null
  return {
    ...here,
    t: now,
    alt: null,
    accuracy: 5,
    speed: TEST_SPEED_MPS,
    heading: alongM >= line.lengthM ? null : bearingDeg(here, ahead),
  }
}
