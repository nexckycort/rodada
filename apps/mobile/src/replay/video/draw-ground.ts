import {
  type GroundTransform,
  groundTransform,
  mercator,
  projectGround,
  type ReplayFrame,
} from '@rodada/core'
import {
  FilterMode,
  MipmapMode,
  type SkCanvas,
  type SkImage,
  Skia,
  type SkPaint,
} from '@shopify/react-native-skia'
import { type Brushes, colors } from './brushes'
import type { GroundImages } from './ground-images'
import { detailOpacity, type GroundTile, VIDEO } from './ground-tiles'
import type { VideoScene } from './scene'

type World = { readonly x: number; readonly y: number }

export type RoutePoint = World & { readonly gap: boolean }

export const routeOf = (scene: VideoScene): readonly RoutePoint[] =>
  scene.replay.path.map((point) => ({ ...mercator(point), gap: point.gap }))

export const drawGround = ({
  canvas,
  brushes,
  scene,
  frame,
  route,
  ground,
  overview,
  tiles,
}: {
  canvas: SkCanvas
  brushes: Brushes
  scene: VideoScene
  frame: ReplayFrame
  route: readonly RoutePoint[]
  ground: GroundImages
  overview: GroundTile
  tiles: readonly GroundTile[]
}) => {
  const transform = groundTransform(frame.camera, VIDEO)
  canvas.clear(Skia.Color(colors.background))
  canvas.save()
  canvas.concat([...transform.matrix])
  drawTile(canvas, brushes.image, transform, overview, ground.overview, 1)
  const opacity = detailOpacity(scene.replay, frame.camera)
  tiles.forEach((tile) =>
    drawTile(
      canvas,
      brushes.image,
      transform,
      tile,
      ground.imageOf(tile),
      opacity
    )
  )
  canvas.restore()
  drawRoute(canvas, brushes, transform, route, frame)
  scene.stops.forEach((stop) =>
    drawDot(canvas, transform, mercator(stop), [
      [15, brushes.rim],
      [11, brushes.stop],
    ])
  )
  drawDot(canvas, transform, mercator(frame.point), [
    [38, brushes.halo],
    [20, brushes.rim],
    [14, brushes.bike],
  ])
}

const drawTile = (
  canvas: SkCanvas,
  paint: SkPaint,
  transform: GroundTransform,
  tile: GroundTile,
  image: SkImage | null,
  opacity: number
) => {
  if (!image || opacity <= 0) return
  paint.setAlphaf(opacity)
  const size = tile.span * transform.scale
  canvas.drawImageRectOptions(
    image,
    { x: 0, y: 0, width: image.width(), height: image.height() },
    {
      x: (tile.x - transform.center.x) * transform.scale,
      y: (tile.y - transform.center.y) * transform.scale,
      width: size,
      height: size,
    },
    FilterMode.Linear,
    MipmapMode.None,
    paint
  )
}

const drawRoute = (
  canvas: SkCanvas,
  brushes: Brushes,
  transform: GroundTransform,
  route: readonly RoutePoint[],
  frame: ReplayFrame
) => {
  const last = Math.floor(frame.reach)
  const head = { ...mercator(frame.point), gap: route[last + 1]?.gap ?? false }
  const done = [...route.slice(0, last + 1), head]
  strokeLine(canvas, transform, route.slice(last), () => true, [brushes.ahead])
  strokeLine(canvas, transform, done, (point) => point.gap, [brushes.gap])
  strokeLine(canvas, transform, done, (point) => !point.gap, [
    brushes.glow,
    brushes.casing,
    brushes.route,
  ])
}

const strokeLine = (
  canvas: SkCanvas,
  transform: GroundTransform,
  points: readonly RoutePoint[],
  belongs: (point: RoutePoint) => boolean,
  paints: readonly SkPaint[]
) => {
  const builder = Skia.PathBuilder.Make()
  const screen = points.map((point) => projectGround(transform, point))
  points.forEach((point, index) => {
    const from = screen[index - 1]
    const to = screen[index]
    if (!from || !to || !belongs(point) || isOutside(from, to)) return
    const previous = points[index - 1]
    const beforeFrom = screen[index - 2]
    const connected =
      previous !== undefined &&
      beforeFrom &&
      belongs(previous) &&
      !isOutside(beforeFrom, from)
    if (!connected) builder.moveTo(from.x, from.y)
    builder.lineTo(to.x, to.y)
  })
  const path = builder.detach()
  paints.forEach((paint) => canvas.drawPath(path, paint))
  path.dispose()
  builder.dispose()
}

const MARGIN = 60

const isOutside = (from: World, to: World) =>
  Math.max(from.x, to.x) < -MARGIN ||
  Math.min(from.x, to.x) > VIDEO.width + MARGIN ||
  Math.max(from.y, to.y) < -MARGIN ||
  Math.min(from.y, to.y) > VIDEO.height + MARGIN

const drawDot = (
  canvas: SkCanvas,
  transform: GroundTransform,
  world: World,
  rings: readonly (readonly [number, SkPaint])[]
) => {
  const point = projectGround(transform, world)
  if (!point || isOutside(point, point)) return
  rings.forEach(([radius, paint]) =>
    canvas.drawCircle(point.x, point.y, radius, paint)
  )
}
