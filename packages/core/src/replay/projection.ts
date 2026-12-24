import type { LatLon } from '../model.ts'
import type { ReplayCamera } from './replay.ts'

const EARTH_CIRCUMFERENCE_M = 40_075_016.686
const RAD = Math.PI / 180
const TILE_PX = 512
const CAMERA_HEIGHTS = 1.5
const NEAREST = 0.05

export type Viewport = { readonly width: number; readonly height: number }

export const mercator = (point: LatLon) => ({
  x: (point.lon + 180) / 360,
  y:
    0.5 -
    Math.log(Math.tan(Math.PI / 4 + (point.lat * RAD) / 2)) / (2 * Math.PI),
})

export const mercatorSpan = (meters: number, lat: number) =>
  meters / (EARTH_CIRCUMFERENCE_M * Math.cos(lat * RAD))

export const zoomForSpan = (span: number, widthPx: number) =>
  Math.log2(widthPx / (TILE_PX * span))

export const groundTransform = (camera: ReplayCamera, viewport: Viewport) => {
  const center = mercator(camera.center)
  const scale = viewport.width / mercatorSpan(camera.acrossM, camera.center.lat)
  const turn = -camera.heading * RAD
  const cosTurn = Math.cos(turn)
  const sinTurn = Math.sin(turn)
  const cosPitch = Math.cos(camera.pitch * RAD)
  const tilt = Math.sin(camera.pitch * RAD) / (viewport.height * CAMERA_HEIGHTS)
  const middle = { x: viewport.width / 2, y: viewport.height / 2 }
  return {
    center,
    scale,
    matrix: [
      cosTurn - middle.x * tilt * sinTurn,
      -sinTurn - middle.x * tilt * cosTurn,
      middle.x,
      cosPitch * sinTurn - middle.y * tilt * sinTurn,
      cosPitch * cosTurn - middle.y * tilt * cosTurn,
      middle.y,
      -tilt * sinTurn,
      -tilt * cosTurn,
      1,
    ] as const,
  }
}

export type GroundTransform = ReturnType<typeof groundTransform>

export const projectGround = (
  transform: GroundTransform,
  world: { readonly x: number; readonly y: number }
) => {
  const x = (world.x - transform.center.x) * transform.scale
  const y = (world.y - transform.center.y) * transform.scale
  const m = transform.matrix
  const depth = m[6] * x + m[7] * y + m[8]
  if (depth < NEAREST) return null
  return {
    x: (m[0] * x + m[1] * y + m[2]) / depth,
    y: (m[3] * x + m[4] * y + m[5]) / depth,
  }
}
