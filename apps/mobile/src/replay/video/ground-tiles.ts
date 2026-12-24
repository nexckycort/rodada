import {
  groundTransform,
  mercator,
  mercatorSpan,
  projectGround,
  type Replay,
  type ReplayCamera,
} from '@rodada/core'

export const VIDEO = { width: 720, height: 1280 } as const

export const MAX_TILES = 40

export const MAX_TILES_IN_VIEW = 12

const TILE_SPAN_PX = 1400
const NEAR_FOLLOW = 1.35
const FRAME_STRIDE = 5
const NEIGHBORS = [-3, -2, -1, 0, 1, 2, 3] as const
const PROBES = [0, 0.25, 0.5, 0.75, 1] as const
const EDGE_PX = 80
const OVERVIEW_MARGIN = 1.3

export type GroundTile = {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly span: number
}

export type GroundPlan = {
  readonly overview: GroundTile
  readonly tiles: readonly GroundTile[]
}

const viewSpan = (camera: ReplayCamera) =>
  mercatorSpan(camera.acrossM, camera.center.lat)

export const planGround = (replay: Replay): GroundPlan => {
  const span =
    (mercatorSpan(replay.followAcrossM, replay.overview.center.lat) *
      TILE_SPAN_PX) /
    VIDEO.width
  const seen = new Map<string, { tile: GroundTile; count: number }>()
  replay.frames
    .filter((_, index) => index % FRAME_STRIDE === 0)
    .filter((frame) => isNear(replay, frame.camera))
    .flatMap((frame) => tilesInView(frame.camera, span))
    .forEach((tile) => {
      const count = seen.get(tile.id)?.count ?? 0
      seen.set(tile.id, { tile, count: count + 1 })
    })
  return {
    overview: overviewTile(replay.overview),
    tiles: [...seen.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, MAX_TILES)
      .map((item) => item.tile),
  }
}

export const isNear = (replay: Replay, camera: ReplayCamera) =>
  camera.acrossM < replay.followAcrossM * NEAR_FOLLOW

export const detailOpacity = (replay: Replay, camera: ReplayCamera) =>
  Math.max(
    0,
    Math.min(
      1,
      (NEAR_FOLLOW - camera.acrossM / replay.followAcrossM) /
        (NEAR_FOLLOW - 1.02)
    )
  )

export const tilesToDraw = (
  tiles: readonly GroundTile[],
  camera: ReplayCamera
) => {
  const center = mercator(camera.center)
  const distance = (tile: GroundTile) =>
    Math.hypot(
      tile.x + tile.span / 2 - center.x,
      tile.y + tile.span / 2 - center.y
    )
  return tiles
    .filter((tile) => isTileInView(tile, camera))
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, MAX_TILES_IN_VIEW)
}

const isTileInView = (tile: GroundTile, camera: ReplayCamera) => {
  const transform = groundTransform(camera, VIDEO)
  return PROBES.some((right) =>
    PROBES.some((down) => {
      const point = projectGround(transform, {
        x: tile.x + tile.span * right,
        y: tile.y + tile.span * down,
      })
      return (
        point !== null &&
        point.x >= -EDGE_PX &&
        point.x <= VIDEO.width + EDGE_PX &&
        point.y >= -EDGE_PX &&
        point.y <= VIDEO.height + EDGE_PX
      )
    })
  )
}

const tilesInView = (camera: ReplayCamera, span: number) => {
  const center = mercator(camera.center)
  const column = Math.floor(center.x / span)
  const row = Math.floor(center.y / span)
  return NEIGHBORS.flatMap((right) =>
    NEIGHBORS.map((down) => ({
      id: `${column + right}:${row + down}`,
      x: (column + right) * span,
      y: (row + down) * span,
      span,
    }))
  ).filter((tile) => isTileInView(tile, camera))
}

const overviewTile = (camera: ReplayCamera): GroundTile => {
  const center = mercator(camera.center)
  const span = (viewSpan(camera) * VIDEO.height * OVERVIEW_MARGIN) / VIDEO.width
  return {
    id: 'overview',
    x: center.x - span / 2,
    y: center.y - span / 2,
    span,
  }
}

export const tileCenter = (tile: GroundTile): [number, number] => {
  const x = tile.x + tile.span / 2
  const y = tile.y + tile.span / 2
  return [
    x * 360 - 180,
    (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
  ]
}
