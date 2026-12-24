import type { GpsSample, LatLon } from '../src/model.ts'

export type Leg =
  | {
      readonly kind: 'ride'
      readonly distanceM: number
      readonly kmh: number
      readonly turnDeg?: number
      readonly climbM?: number
      readonly signal?: boolean
    }
  | {
      readonly kind: 'stop'
      readonly seconds: number
      readonly driftM?: number
    }

export type TraceOptions = {
  readonly start?: LatLon
  readonly startT?: number
  readonly seed?: number
  readonly deviceSpeed?: boolean
  readonly noiseM?: number
  readonly startAltM?: number | null
}

export type TruthStop = {
  readonly from: number
  readonly to: number
  readonly lat: number
  readonly lon: number
}

export const MEDELLIN: LatLon = { lat: 6.2442, lon: -75.5812 }
export const RIDE_START = Date.UTC(2026, 11, 6, 12, 0, 0)

const ACCEL = 2.5
const METERS_PER_DEG = 111_320

export const synthesizeRide = (
  legs: readonly Leg[],
  options: TraceOptions = {}
) => {
  const start = options.start ?? MEDELLIN
  const startT = options.startT ?? RIDE_START
  const random = mulberry32(options.seed ?? 7)
  const gauss = () =>
    Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
  const noiseM = options.noiseM ?? 3
  const timeline = buildTimeline(legs)
  const totalS = timeline.reduce((sum, leg) => sum + leg.durationS, 0)
  const noise = { x: 0, y: 0, alt: 0 }
  const samples: GpsSample[] = []
  const cursor = { index: 0 }
  for (let second = 0; second <= totalS; second++) {
    while ((timeline[cursor.index]?.endS ?? Infinity) < second) cursor.index++
    const leg = timeline[cursor.index] ?? timeline[timeline.length - 1]
    if (leg === undefined) break
    const state = leg.at(second - leg.startS)
    noise.x = 0.9 * noise.x + 0.436 * noiseM * gauss()
    noise.y = 0.9 * noise.y + 0.436 * noiseM * gauss()
    noise.alt = 0.9 * noise.alt + 0.436 * 3 * gauss()
    if (!state.signal) continue
    const x = state.x + noise.x
    const y = state.y + noise.y
    const deviceSpeed =
      state.speed > 0
        ? Math.max(0, state.speed + 0.3 * gauss())
        : Math.abs(0.3 * gauss())
    samples.push({
      t: startT + second * 1000,
      lat: start.lat + y / METERS_PER_DEG,
      lon:
        start.lon +
        x / (METERS_PER_DEG * Math.cos((start.lat * Math.PI) / 180)),
      alt:
        options.startAltM === null
          ? null
          : (options.startAltM ?? 1500) + state.alt + noise.alt,
      accuracy: 4 + 4 * random(),
      speed: options.deviceSpeed === false ? null : deviceSpeed,
      heading: null,
    })
  }
  const toLatLon = (point: { readonly x: number; readonly y: number }) => ({
    lat: start.lat + point.y / METERS_PER_DEG,
    lon:
      start.lon +
      point.x / (METERS_PER_DEG * Math.cos((start.lat * Math.PI) / 180)),
  })
  return {
    samples,
    truth: {
      distanceM: legs.reduce(
        (sum, leg) => sum + (leg.kind === 'ride' ? leg.distanceM : 0),
        0
      ),
      movingS: timeline
        .filter((leg) => leg.kind === 'ride')
        .reduce((sum, leg) => sum + leg.durationS, 0),
      elapsedS: Math.floor(totalS),
      stops: timeline
        .filter((leg) => leg.kind === 'stop')
        .map((leg): TruthStop => ({
          from: startT + leg.startS * 1000,
          to: startT + leg.endS * 1000,
          ...toLatLon(leg.at(0)),
        })),
    },
  }
}

type TimedLeg = {
  readonly kind: Leg['kind']
  readonly startS: number
  readonly endS: number
  readonly durationS: number
  readonly at: (tau: number) => {
    readonly x: number
    readonly y: number
    readonly alt: number
    readonly speed: number
    readonly signal: boolean
  }
}

const buildTimeline = (legs: readonly Leg[]) => {
  const pose = { x: 0, y: 0, alt: 0, heading: 0, t: 0 }
  return legs.map((leg): TimedLeg => {
    const origin = { ...pose }
    if (leg.kind === 'stop') {
      const driftM = leg.driftM ?? 0
      const phase = origin.t
      pose.t += leg.seconds
      return {
        kind: 'stop',
        startS: origin.t,
        endS: pose.t,
        durationS: leg.seconds,
        at: (tau) => {
          const envelope = Math.min(1, tau / 20, (leg.seconds - tau) / 20)
          const wobble = (period: number, offset: number) =>
            Math.sin((2 * Math.PI * tau) / period + phase + offset)
          return {
            x:
              origin.x +
              driftM * envelope * (0.7 * wobble(170, 0) + 0.3 * wobble(53, 1)),
            y:
              origin.y +
              driftM * envelope * (0.7 * wobble(130, 2) + 0.3 * wobble(41, 3)),
            alt: origin.alt,
            speed: 0,
            signal: true,
          }
        },
      }
    }
    pose.heading += ((leg.turnDeg ?? 0) * Math.PI) / 180
    const profile = speedProfile(leg.distanceM, leg.kmh / 3.6)
    const dirX = Math.sin(pose.heading)
    const dirY = Math.cos(pose.heading)
    pose.x += dirX * leg.distanceM
    pose.y += dirY * leg.distanceM
    pose.alt += leg.climbM ?? 0
    pose.t += profile.durationS
    return {
      kind: 'ride',
      startS: origin.t,
      endS: pose.t,
      durationS: profile.durationS,
      at: (tau) => {
        const travelled = profile.distanceAt(tau)
        return {
          x: origin.x + dirX * travelled,
          y: origin.y + dirY * travelled,
          alt: origin.alt + ((leg.climbM ?? 0) * travelled) / leg.distanceM,
          speed: profile.speedAt(tau),
          signal: leg.signal ?? true,
        }
      },
    }
  })
}

const speedProfile = (distanceM: number, cruiseMps: number) => {
  const peak = Math.min(cruiseMps, Math.sqrt(ACCEL * distanceM))
  const rampS = peak / ACCEL
  const rampM = (peak * rampS) / 2
  const cruiseS = (distanceM - 2 * rampM) / peak
  const durationS = 2 * rampS + cruiseS
  const clamp = (tau: number) => Math.max(0, Math.min(durationS, tau))
  return {
    durationS,
    speedAt: (raw: number) => {
      const tau = clamp(raw)
      if (tau < rampS) return ACCEL * tau
      if (tau > rampS + cruiseS) return ACCEL * (durationS - tau)
      return peak
    },
    distanceAt: (raw: number) => {
      const tau = clamp(raw)
      if (tau < rampS) return (ACCEL * tau * tau) / 2
      if (tau <= rampS + cruiseS) return rampM + peak * (tau - rampS)
      const left = durationS - tau
      return distanceM - (ACCEL * left * left) / 2
    },
  }
}

export const mulberry32 = (seed: number) => {
  const state = { value: seed >>> 0 }
  return () => {
    state.value = (state.value + 0x6d2b79f5) >>> 0
    const a = Math.imul(state.value ^ (state.value >>> 15), state.value | 1)
    const b = a ^ (a + Math.imul(a ^ (a >>> 7), a | 61))
    return ((b ^ (b >>> 14)) >>> 0) / 4294967296
  }
}
