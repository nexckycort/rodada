import { measureRide } from '../analyze.ts'
import { haversineM } from '../geo.ts'
import type {
  ElevationPoint,
  GpsSample,
  LatLon,
  PauseInterval,
  Stop,
} from '../model.ts'
import { blendCamera, headingsAlong } from './camera.ts'
import { buildPath, lerp, pathAt, type ReplayPoint } from './path.ts'
import { buildTimeline } from './timeline.ts'
import { REPLAY_FPS, REPLAY_TUNING } from './tuning.ts'

export type ReplayCamera = {
  readonly center: LatLon
  readonly heading: number
  readonly pitch: number
  readonly acrossM: number
}

export type ReplayFrame = {
  readonly phase: 'intro' | 'ride' | 'stop' | 'outro'
  readonly point: LatLon
  readonly reach: number
  readonly camera: ReplayCamera
  readonly distanceM: number
  readonly kmh: number | null
  readonly altM: number | null
  readonly stopId: string | null
  readonly stopProgress: number
}

export type ReplayStop = {
  readonly id: string
  readonly startS: number
  readonly holdS: number
}

export type Replay = {
  readonly durationS: number
  readonly path: readonly ReplayPoint[]
  readonly stops: readonly ReplayStop[]
  readonly overview: ReplayCamera
  readonly followAcrossM: number
  readonly frames: readonly ReplayFrame[]
}

export const buildReplay = ({
  samples,
  pauses,
  stops,
}: {
  readonly samples: readonly GpsSample[]
  readonly pauses: readonly PauseInterval[]
  readonly stops: readonly Stop[]
}): Replay | null => {
  const ride = measureRide(samples, { pauses })
  const path = buildPath(ride)
  if (!path) return null
  const timeline = buildTimeline(
    path.lengthM,
    stops.map((stop) => ({
      id: stop.id,
      at: path.positionAt(stop.startedAt),
      durationS: stop.durationS,
      hasPhoto: stop.photos.length > 0,
      named: stop.placeName !== null,
    }))
  )
  const followAcrossM = Math.max(
    REPLAY_TUNING.minAcrossM,
    path.lengthM / (timeline.travelS * REPLAY_TUNING.acrossPerSecond)
  )
  const times = Array.from(
    { length: Math.round(timeline.durationS * REPLAY_FPS) + 1 },
    (_, index) => index / REPLAY_FPS
  )
  const reaches = times.map((s) => timeline.positionAt(s) / path.stepM)
  const spots = reaches.map((reach) => pathAt(path.points, reach))
  const headings = headingsAlong(
    path.points,
    reaches,
    followAcrossM,
    path.stepM
  )
  const overview = overviewOf(path.points, followAcrossM)
  const altitudeAt = altitudes(ride.elevation.profile)
  const window = Math.round(REPLAY_TUNING.speedWindowS * REPLAY_FPS)
  const frames = spots.map((spot, index): ReplayFrame => {
    const s = times[index] ?? 0
    const hold = timeline.holdAt(s)
    const phase = phaseAt(s, timeline.rideEndS, hold !== null)
    const follow = {
      center: { lat: spot.lat, lon: spot.lon },
      heading: headings[index] ?? 0,
      pitch: REPLAY_TUNING.pitchDeg,
      acrossM: followAcrossM,
    }
    const riding = phase === 'ride'
    return {
      phase,
      point: follow.center,
      reach: reaches[index] ?? 0,
      camera: cameraAt(s, timeline.rideEndS, overview, follow),
      distanceM: spot.distanceM,
      kmh:
        riding && spot.gap
          ? null
          : riding
            ? speedBetween(
                spots[Math.max(0, index - window)] ?? spot,
                spots[Math.min(spots.length - 1, index + window)] ?? spot
              )
            : 0,
      altM: altitudeAt(spot.distanceM),
      stopId: hold?.id ?? null,
      stopProgress: hold ? (s - hold.startS) / hold.holdS : 0,
    }
  })
  return {
    durationS: (frames.length - 1) / REPLAY_FPS,
    path: path.points,
    stops: timeline.holds.map((hold) => ({
      id: hold.id,
      startS: hold.startS,
      holdS: hold.holdS,
    })),
    overview,
    followAcrossM,
    frames,
  }
}

export const replayAt = (replay: Replay, s: number): ReplayFrame => {
  const frame =
    replay.frames[
      Math.max(
        0,
        Math.min(replay.frames.length - 1, Math.round(s * REPLAY_FPS))
      )
    ]
  if (!frame) throw new Error('A replay always has frames')
  return frame
}

const phaseAt = (s: number, rideEndS: number, held: boolean) => {
  if (s < REPLAY_TUNING.introS) return 'intro'
  if (s >= rideEndS) return 'outro'
  return held ? 'stop' : 'ride'
}

const cameraAt = (
  s: number,
  rideEndS: number,
  overview: ReplayCamera,
  follow: ReplayCamera
) => {
  if (s < REPLAY_TUNING.introS)
    return blendCamera(overview, follow, s / REPLAY_TUNING.introS)
  if (s < rideEndS) return follow
  return blendCamera(
    follow,
    overview,
    Math.min(1, (s - rideEndS) / REPLAY_TUNING.outroMoveS)
  )
}

const speedBetween = (from: ReplayPoint, to: ReplayPoint) => {
  const movingS = to.movingS - from.movingS
  return movingS > 0 ? ((to.distanceM - from.distanceM) / movingS) * 3.6 : 0
}

const overviewOf = (
  points: readonly ReplayPoint[],
  followAcrossM: number
): ReplayCamera => {
  const bounds = points.reduce(
    (box, point) => ({
      south: Math.min(box.south, point.lat),
      north: Math.max(box.north, point.lat),
      west: Math.min(box.west, point.lon),
      east: Math.max(box.east, point.lon),
    }),
    { south: Infinity, north: -Infinity, west: Infinity, east: -Infinity }
  )
  const center = {
    lat: (bounds.south + bounds.north) / 2,
    lon: (bounds.west + bounds.east) / 2,
  }
  const widthM = haversineM(
    { lat: center.lat, lon: bounds.west },
    { lat: center.lat, lon: bounds.east }
  )
  const heightM = haversineM(
    { lat: bounds.south, lon: center.lon },
    { lat: bounds.north, lon: center.lon }
  )
  return {
    center,
    heading: 0,
    pitch: 0,
    acrossM: Math.max(
      followAcrossM,
      widthM * REPLAY_TUNING.overviewMargin,
      (heightM * REPLAY_TUNING.overviewMargin) / REPLAY_TUNING.overviewAspect
    ),
  }
}

const altitudes =
  (profile: readonly ElevationPoint[]) => (distanceM: number) => {
    const next = profile.findIndex((point) => point.distanceM >= distanceM)
    const to = profile[next === -1 ? profile.length - 1 : next]
    const from = profile[Math.max(0, next - 1)] ?? to
    if (!to || !from) return null
    if (next === -1 || to.distanceM === from.distanceM) return to.altM
    return lerp(
      from.altM,
      to.altM,
      Math.max(
        0,
        Math.min(
          1,
          (distanceM - from.distanceM) / (to.distanceM - from.distanceM)
        )
      )
    )
  }
