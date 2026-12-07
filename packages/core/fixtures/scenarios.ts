import { type Leg, type TraceOptions, synthesizeRide } from './synth.ts'

const cityBlocks = (blocks: number, kmh: number, lightS: number): Leg[] =>
  Array.from({ length: blocks }, (_, index): Leg[] => [
    {
      kind: 'ride',
      distanceM: 600 + 150 * (index % 3),
      kmh,
      turnDeg: index % 2 === 0 ? 90 : -90,
    },
    { kind: 'stop', seconds: lightS, driftM: 3 },
  ]).flat()

export const urbanWithLights = (options: TraceOptions = {}) =>
  synthesizeRide(
    [
      ...cityBlocks(5, 40, 40),
      { kind: 'ride', distanceM: 900, kmh: 40, turnDeg: 45 },
    ],
    options
  )

export const homeOxxoBreakfast = (options: TraceOptions = {}) =>
  synthesizeRide(
    [
      { kind: 'ride', distanceM: 2500, kmh: 45, climbM: 40 },
      { kind: 'stop', seconds: 35, driftM: 3 },
      { kind: 'ride', distanceM: 4000, kmh: 55, turnDeg: 70, climbM: -20 },
      { kind: 'stop', seconds: 15 * 60, driftM: 15 },
      { kind: 'ride', distanceM: 1200, kmh: 35, turnDeg: -90 },
      { kind: 'stop', seconds: 45, driftM: 3 },
      { kind: 'ride', distanceM: 18_000, kmh: 80, turnDeg: 30, climbM: 600 },
      { kind: 'ride', distanceM: 6000, kmh: 60, turnDeg: -40, climbM: -150 },
      { kind: 'stop', seconds: 40 * 60, driftM: 15 },
      { kind: 'ride', distanceM: 24_000, kmh: 75, turnDeg: 180, climbM: -450 },
      { kind: 'stop', seconds: 30, driftM: 3 },
      { kind: 'ride', distanceM: 3000, kmh: 45, turnDeg: 20, climbM: -20 },
    ],
    options
  )

export const tunnel = (options: TraceOptions = {}) =>
  synthesizeRide(
    [
      { kind: 'ride', distanceM: 5000, kmh: 60 },
      { kind: 'ride', distanceM: 3000, kmh: 60, signal: false },
      { kind: 'ride', distanceM: 4000, kmh: 60 },
    ],
    options
  )

export const longRide = (hours: number, options: TraceOptions = {}) =>
  synthesizeRide(
    Array.from({ length: hours * 4 }, (_, index): Leg[] => [
      {
        kind: 'ride',
        distanceM: 14_000,
        kmh: 70,
        turnDeg: index % 2 === 0 ? 25 : -25,
        climbM: index % 2 === 0 ? 200 : -200,
      },
      { kind: 'stop', seconds: index % 4 === 0 ? 180 : 40, driftM: 10 },
    ]).flat(),
    options
  )
