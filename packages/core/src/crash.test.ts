import { describe, expect, test } from 'bun:test'
import {
  crashThenSilence,
  crashThenStill,
  crashWithoutGps,
  fallAndRideOn,
  hardBraking,
  phoneDroppedWhileParked,
  phoneHangingWhileRiding,
  phoneLeftOnTheRoad,
  pocketStop,
  pothole,
  potholeThenHardStop,
  speedBump,
} from '../fixtures/crashes.ts'
import { judgeCrash, measureImpact } from './crash.ts'
import { CRASH_TUNING } from './tuning.ts'

type Trace = ReturnType<typeof crashThenStill>

const impactOf = (trace: Trace) => {
  const impact = measureImpact(trace.accel)
  if (impact === null) throw new Error('empty trace')
  return impact
}

const verdict = (trace: Trace) =>
  judgeCrash(impactOf(trace), trace.track, trace.endedAt)

describe('a crash', () => {
  test('is a strong hit at speed, a sudden stop and stillness', () => {
    expect(verdict(crashThenStill())).toBe('crash')
  })

  test('is also seen when the phone gives no GPS speed', () => {
    expect(verdict(crashThenStill(40, false))).toBe('crash')
  })

  test('waits for the stillness before raising the alarm', () => {
    expect(verdict(crashThenStill(10))).toBe('pending')
  })

  test('is measured by its peak and how much the phone turned', () => {
    const impact = impactOf(crashThenStill())
    expect(impact.peakG).toBeGreaterThan(CRASH_TUNING.hardPeakG)
    expect(impact.turnedDeg ?? 0).toBeGreaterThan(CRASH_TUNING.minTurnDeg)
  })
})

describe('what happens on every ride is not a crash', () => {
  test('a pothole, because the bike keeps going', () => {
    expect(impactOf(pothole()).peakG).toBeGreaterThan(CRASH_TUNING.triggerG)
    expect(verdict(pothole())).not.toBe('crash')
  })

  test('a pothole followed by a stop to check the wheel', () => {
    expect(verdict(potholeThenHardStop())).toBe('weak')
  })

  test('braking hard until it stops', () => {
    expect(impactOf(hardBraking()).peakG).toBeLessThan(CRASH_TUNING.triggerG)
    expect(verdict(hardBraking())).toBe('weak')
  })

  test('a speed bump', () => {
    expect(impactOf(speedBump()).peakG).toBeLessThan(CRASH_TUNING.triggerG)
    expect(verdict(speedBump())).toBe('weak')
  })

  test('the phone in a pocket while the rider stops and gets off', () => {
    expect(verdict(pocketStop())).toBe('weak')
  })

  test('the phone falling from the mount while parked', () => {
    const impact = impactOf(phoneDroppedWhileParked())
    expect(impact.peakG).toBeGreaterThan(CRASH_TUNING.hardPeakG)
    expect(impact.freeFallMs).toBeGreaterThan(300)
    expect(verdict(phoneDroppedWhileParked())).toBe('slow')
  })

  test('the phone coming off the mount and riding along', () => {
    expect(verdict(phoneHangingWhileRiding())).toBe('kept-moving')
  })

  test('a fall the rider gets up from and rides on', () => {
    expect(verdict(fallAndRideOn())).toBe('moved-again')
  })
})

describe('known limits', () => {
  test('a phone left on the road at speed looks like a crash', () => {
    expect(verdict(phoneLeftOnTheRoad())).toBe('crash')
  })

  test('without GPS there is no way to know the speed', () => {
    expect(verdict(crashWithoutGps())).toBe('no-gps')
  })

  test('if the GPS goes quiet after the hit it gives up', () => {
    expect(verdict(crashThenSilence())).toBe('no-gps')
  })
})
