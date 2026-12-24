import { describe, expect, test } from 'bun:test'
import {
  type GroupAlertState,
  type GroupRider,
  initialOwnRide,
  type OwnRide,
  riderStatus,
  stepGroupAlerts,
  stepOwnRide,
  stoppedSeconds,
} from './group.ts'
import type { GpsSample } from './model.ts'

const METERS_PER_DEGREE = 111_195

const north = (meters: number) => ({ lat: meters / METERS_PER_DEGREE, lon: 0 })

const sample = (seconds: number, meters: number, accuracy = 5): GpsSample => ({
  t: seconds * 1000,
  ...north(meters),
  alt: null,
  accuracy,
  speed: null,
  heading: null,
})

const ride = (samples: readonly GpsSample[]) =>
  samples.reduce(stepOwnRide, initialOwnRide)

const northTo = (meters: number) =>
  ride(
    Array.from({ length: 21 }, (_, index) =>
      sample(index * 10, meters - 2000 + index * 100)
    )
  )

const ana = (
  meters: number,
  position: { ageS?: number; stoppedS?: number } = {}
): GroupRider => ({
  id: 'ana',
  name: 'Ana',
  position: { ...north(meters), ageS: 0, stoppedS: 0, ...position },
})

const follow = (steps: readonly (readonly [OwnRide, GroupRider])[]) =>
  steps.reduce<{ state: GroupAlertState; kinds: string[][] }>(
    (seen, [own, rider]) => {
      const next = stepGroupAlerts(seen.state, [rider], own)
      return {
        state: next.state,
        kinds: [...seen.kinds, next.alerts.map((alert) => alert.kind)],
      }
    },
    { state: {}, kinds: [] }
  ).kinds

describe('stepOwnRide', () => {
  test('counts how long I have been in the same spot', () => {
    const own = ride([
      sample(0, 0),
      sample(10, 200),
      sample(100, 220),
      sample(190, 195),
    ])
    expect(stoppedSeconds(own)).toBe(180)
    expect(stoppedSeconds(stepOwnRide(own, sample(200, 300)))).toBe(0)
  })

  test('a bad fix does not count as moving', () => {
    const own = ride([sample(0, 0), sample(60, 400, 90), sample(120, 10)])
    expect(stoppedSeconds(own)).toBe(120)
  })

  test('knows nothing before the first fix', () => {
    expect(stoppedSeconds(initialOwnRide)).toBe(0)
  })
})

describe('riderStatus', () => {
  const at = { lat: 0, lon: 0 }

  test('tells riding, stopped, lost and not sharing apart', () => {
    expect(riderStatus(null)).toEqual({ kind: 'hidden' })
    expect(riderStatus({ ...at, ageS: 5, stoppedS: 0 })).toEqual({
      kind: 'riding',
    })
    expect(riderStatus({ ...at, ageS: 5, stoppedS: 200 })).toEqual({
      kind: 'stopped',
      forS: 205,
    })
    expect(riderStatus({ ...at, ageS: 300, stoppedS: 200 })).toEqual({
      kind: 'lost',
      forS: 300,
    })
  })

  test('keeps aging while I get no answers', () => {
    const position = { ...at, ageS: 10, stoppedS: 0 }
    expect(riderStatus(position, 60).kind).toBe('riding')
    expect(riderStatus(position, 110)).toEqual({ kind: 'lost', forS: 120 })
  })
})

describe('stepGroupAlerts', () => {
  const me = northTo(5000)

  test('warns once when someone I left behind stops, and again next time', () => {
    expect(
      follow([
        [me, ana(4000)],
        [me, ana(4000, { stoppedS: 170 })],
        [me, ana(4000, { stoppedS: 185 })],
        [me, ana(4000, { stoppedS: 400 })],
        [me, ana(4200)],
        [me, ana(4200, { stoppedS: 181 })],
      ])
    ).toEqual([[], [], ['stopped'], [], [], ['stopped']])
  })

  test('says nothing while we are stopped together, but does if I leave', () => {
    expect(
      follow([
        [me, ana(4950)],
        [me, ana(4950, { stoppedS: 600 })],
        [northTo(5400), ana(4950, { stoppedS: 660 })],
      ])
    ).toEqual([[], [], ['stopped']])
  })

  test('warns when someone falls over 2 km behind, without flickering', () => {
    expect(
      follow([
        [me, ana(4000)],
        [me, ana(2900)],
        [me, ana(3100)],
        [me, ana(2900)],
        [me, ana(3600)],
        [me, ana(2900)],
      ])
    ).toEqual([[], ['behind'], [], [], [], ['behind']])
  })

  test('someone far ahead is not behind', () => {
    expect(
      follow([
        [me, ana(6000)],
        [me, ana(7500)],
      ])
    ).toEqual([[], []])
  })

  test('does not judge a rider who never rode with me', () => {
    expect(follow([[me, ana(0, { stoppedS: 900 })]])).toEqual([[]])
  })

  test('losing signal is not falling behind nor stopping', () => {
    expect(
      follow([
        [me, ana(4000)],
        [northTo(9000), ana(4000, { ageS: 300 })],
        [northTo(9000), ana(4000, { ageS: 10 })],
      ])
    ).toEqual([[], [], ['behind']])
  })

  test('forgets the riders who left', () => {
    const { state } = stepGroupAlerts({}, [ana(4000)], me)
    expect(stepGroupAlerts(state, [], me).state).toEqual({})
  })
})
