import type { AccelSample } from '../src/crash.ts'
import type { GpsSample } from '../src/model.ts'
import { MEDELLIN, RIDE_START } from './synth.ts'

type Vector = readonly [x: number, y: number, z: number]

type Phase = {
  readonly seconds: number
  readonly kmh: readonly [from: number, to: number]
  readonly gravity: Vector
  readonly shakeG?: number
  readonly bump?: {
    readonly atS: number
    readonly ms: number
    readonly g: Vector
  }
  readonly signal?: boolean
}

const MOUNTED: Vector = [0, 0.8, 0.6]
const ON_ITS_SIDE: Vector = [0.95, 0.1, 0.3]
const FACE_DOWN: Vector = [0.1, 0, -0.99]
const FALLING: Vector = [0, 0, 0]

const RATE_HZ = 100

const synthesizeImpact = (phases: readonly Phase[], deviceSpeed = true) => {
  const noise = pseudoNoise()
  const accel: AccelSample[] = []
  const track: GpsSample[] = []
  const at = { t: RIDE_START, metres: 0 }
  phases.forEach((phase) => {
    const steps = Math.round(phase.seconds * RATE_HZ)
    for (let step = 0; step < steps; step++) {
      const share = step / steps
      const kmh = phase.kmh[0] + (phase.kmh[1] - phase.kmh[0]) * share
      const intoBump =
        phase.bump === undefined
          ? -1
          : ((step / RATE_HZ - phase.bump.atS) * 1000) / phase.bump.ms
      const pulse =
        intoBump >= 0 && intoBump <= 1 ? Math.sin(Math.PI * intoBump) : 0
      const axis = (index: 0 | 1 | 2) =>
        phase.gravity[index] +
        (phase.bump?.g[index] ?? 0) * pulse +
        (phase.shakeG ?? 0) * noise()
      accel.push({ t: at.t, x: axis(0), y: axis(1), z: axis(2) })
      if ((at.t - RIDE_START) % 1000 === 0 && phase.signal !== false)
        track.push({
          t: at.t,
          lat: MEDELLIN.lat + (at.metres + noise()) / 111_320,
          lon: MEDELLIN.lon,
          alt: null,
          accuracy: 5,
          speed: deviceSpeed ? kmh / 3.6 : null,
          heading: null,
        })
      at.t += 1000 / RATE_HZ
      at.metres += kmh / 3.6 / RATE_HZ
    }
  })
  return { accel, track, endedAt: at.t }
}

const riding = (kmh: number, seconds = 10): Phase => ({
  seconds,
  kmh: [kmh, kmh],
  gravity: MOUNTED,
  shakeG: 0.35,
})

const lying = (seconds: number, gravity = ON_ITS_SIDE): Phase => ({
  seconds,
  kmh: [0, 0],
  gravity,
  shakeG: 0.02,
})

export const crashThenStill = (stillS = 40, deviceSpeed = true) =>
  synthesizeImpact(
    [
      riding(60),
      {
        seconds: 3,
        kmh: [60, 0],
        gravity: ON_ITS_SIDE,
        shakeG: 0.8,
        bump: { atS: 0.1, ms: 90, g: [6, -3, 2] },
      },
      lying(stillS),
    ],
    deviceSpeed
  )

export const crashWithoutGps = () =>
  synthesizeImpact([
    { ...riding(60), signal: false },
    {
      seconds: 3,
      kmh: [60, 0],
      gravity: ON_ITS_SIDE,
      bump: { atS: 0.1, ms: 90, g: [6, -3, 2] },
      signal: false,
    },
    { ...lying(40), signal: false },
  ])

export const crashThenSilence = () =>
  synthesizeImpact([
    riding(60),
    {
      seconds: 0.9,
      kmh: [60, 40],
      gravity: ON_ITS_SIDE,
      bump: { atS: 0.1, ms: 90, g: [6, -3, 2] },
      signal: false,
    },
    { ...lying(100), signal: false },
  ])

export const fallAndRideOn = () =>
  synthesizeImpact([
    riding(40),
    {
      seconds: 3,
      kmh: [40, 0],
      gravity: ON_ITS_SIDE,
      bump: { atS: 0.1, ms: 90, g: [6, -3, 2] },
    },
    lying(10),
    riding(30, 30),
  ])

export const pothole = () =>
  synthesizeImpact([
    riding(50),
    { ...riding(50, 1), bump: { atS: 0.2, ms: 40, g: [0.5, 4.2, 3] } },
    riding(48, 40),
  ])

export const potholeThenHardStop = () =>
  synthesizeImpact([
    riding(50),
    { ...riding(50, 1), bump: { atS: 0.2, ms: 40, g: [0.5, 4.2, 3] } },
    { seconds: 3, kmh: [50, 0], gravity: [0, 0.5, 0.9], shakeG: 0.3 },
    { seconds: 40, kmh: [0, 0], gravity: MOUNTED, shakeG: 0.05 },
  ])

export const hardBraking = () =>
  synthesizeImpact([
    riding(80),
    { seconds: 3, kmh: [80, 0], gravity: [0, 0.2, 1.3], shakeG: 0.4 },
    { seconds: 40, kmh: [0, 0], gravity: MOUNTED, shakeG: 0.05 },
  ])

export const speedBump = () =>
  synthesizeImpact([
    riding(30),
    { ...riding(20, 1), bump: { atS: 0.2, ms: 150, g: [0.2, 1.8, 1.4] } },
    { ...riding(20, 1), bump: { atS: 0.1, ms: 150, g: [0.2, 1.6, 1.2] } },
    riding(30, 40),
  ])

export const pocketStop = () =>
  synthesizeImpact([
    { ...riding(40), shakeG: 0.5 },
    { seconds: 4, kmh: [40, 0], gravity: MOUNTED, shakeG: 0.5 },
    {
      seconds: 3,
      kmh: [0, 0],
      gravity: ON_ITS_SIDE,
      shakeG: 0.6,
      bump: { atS: 1, ms: 120, g: [1.2, 0.8, 0.5] },
    },
    lying(40),
  ])

const phoneDrop = (kmh: number): Phase[] => [
  { seconds: 0.45, kmh: [kmh, kmh], gravity: FALLING },
  {
    seconds: 1,
    kmh: [kmh, 0],
    gravity: FACE_DOWN,
    shakeG: 0.5,
    bump: { atS: 0, ms: 30, g: [2, 3, 11] },
  },
]

export const phoneDroppedWhileParked = () =>
  synthesizeImpact([riding(0), ...phoneDrop(0), lying(40, FACE_DOWN)])

export const phoneHangingWhileRiding = () =>
  synthesizeImpact([
    riding(50),
    {
      seconds: 1,
      kmh: [50, 50],
      gravity: FACE_DOWN,
      bump: { atS: 0.3, ms: 30, g: [2, 3, 6] },
    },
    { ...riding(50, 40), gravity: FACE_DOWN },
  ])

export const phoneLeftOnTheRoad = () =>
  synthesizeImpact([riding(50), ...phoneDrop(50), lying(40, FACE_DOWN)])

const pseudoNoise = () => {
  const state = { value: 11 }
  return () => {
    state.value = (state.value * 48_271) % 2_147_483_647
    return (state.value / 2_147_483_647) * 2 - 1
  }
}
