export * from './model.ts'
export { analyzeRide, cropSamples } from './analyze.ts'
export {
  estimateFuel,
  fromLiters,
  LITERS_PER_US_GALLON,
  toLiters,
} from './fuel.ts'
export { haversineM, hideEnds, simplify } from './geo.ts'
export { toGpx } from './gpx.ts'
export { fromGpx, type GpxTrack } from './gpx-import.ts'
export {
  type AutoPauseState,
  initialAutoPause,
  initialLive,
  liveStats,
  type LiveState,
  stepAutoPause,
  stepLive,
} from './live.ts'
export { dropStaleStart } from './stale-start.ts'
export { decodeSamples, encodeSamples } from './track-codec.ts'
export { RIDE_TUNING } from './tuning.ts'
export {
  type FollowEvent,
  type FollowPhase,
  type FollowState,
  type FollowStep,
  initialFollow,
  remainingM,
  stepFollow,
  type WayBack,
} from './route/follow.ts'
export { type GpxRoute, routesFromGpx, routeToGpx } from './route/gpx-route.ts'
export {
  angleBetween,
  bearingDeg,
  pointAt,
  routeLine,
  type RouteLine,
  type RoutePoint,
} from './route/line.ts'
export {
  type RouteShape,
  shapeFromRide,
  shapeRoute,
  thinBetween,
} from './route/shape.ts'
export {
  type GuidedRoute,
  MANEUVER_KINDS,
  type ManeuverKind,
  navigationOf,
  type NavigationPhase,
  type NavigationState,
  type NextManeuver,
  type RouteStep,
} from './route/navigate.ts'
export {
  type GuideCue,
  type GuideVoice,
  guideVoice,
  type ManeuverStage,
  stepGuide,
} from './route/guide.ts'
export {
  type Detour,
  rejoinPoint,
  resumeOn,
  spliceRoute,
} from './route/rejoin.ts'
export {
  chooseLoop,
  chooseRoute,
  type CurvePreference,
  type RouteCandidate,
} from './route/choose.ts'
export { type RouteCurves, routeCurves } from './route/curves.ts'
export { repeatedShare } from './route/overlap.ts'
