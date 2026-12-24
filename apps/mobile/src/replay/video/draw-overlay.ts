import type { ReplayFrame } from '@rodada/core'
import {
  ClipOp,
  FilterMode,
  MipmapMode,
  type SkCanvas,
  type SkImage,
} from '@shopify/react-native-skia'
import type { Brushes } from './brushes'
import { VIDEO } from './ground-tiles'
import type { SceneStop, VideoScene } from './scene'
import { writeText } from './text'

const EDGE = 48
const INNER = VIDEO.width - EDGE * 2
const MIDDLE = VIDEO.width / 2
const PHOTO = { x: 100, y: 190, width: 520, height: 360 } as const
const CORNER = 28

type Overlay = {
  canvas: SkCanvas
  brushes: Brushes
  scene: VideoScene
  frame: ReplayFrame
}

export const drawOverlay = ({
  photo,
  hasMap,
  outroShare,
  ...overlay
}: Overlay & {
  photo: SkImage | null
  hasMap: boolean
  outroShare: number
}) => {
  drawTitle(overlay)
  const stop = overlay.scene.stops.find(
    (item) => item.id === overlay.frame.stopId
  )
  if (stop) drawStop(overlay, stop, photo)
  if (overlay.frame.phase === 'outro') drawEnding(overlay, outroShare)
  else drawNumbers(overlay)
  drawFooter(overlay, hasMap)
}

const drawTitle = ({ canvas, brushes, scene }: Overlay) => {
  canvas.drawRect(
    { x: 0, y: 0, width: VIDEO.width, height: 300 },
    brushes.topShade
  )
  writeText(
    canvas,
    scene.title.toUpperCase(),
    { x: EDGE, y: 100, maxWidth: INNER },
    brushes.font.title,
    brushes.ink
  )
  writeText(
    canvas,
    scene.date,
    { x: EDGE, y: 140, maxWidth: INNER },
    brushes.font.label,
    brushes.muted
  )
}

const drawNumbers = ({ canvas, brushes, scene, frame }: Overlay) => {
  const { words, format, replay } = scene
  canvas.drawRect(
    { x: 0, y: 820, width: VIDEO.width, height: VIDEO.height - 820 },
    brushes.bottomShade
  )
  if (frame.kmh === null) {
    writeText(
      canvas,
      words.gap,
      { x: EDGE, y: 1040, maxWidth: INNER },
      brushes.font.body,
      brushes.ink
    )
  } else {
    const speed = format.speed(frame.kmh)
    writeText(
      canvas,
      speed,
      { x: EDGE, y: 1060, maxWidth: 400 },
      brushes.font.hero,
      brushes.ink
    )
    writeText(
      canvas,
      words.speedUnit,
      {
        x: EDGE + brushes.font.hero.getTextWidth(speed) + 18,
        y: 1060,
        maxWidth: 160,
      },
      brushes.font.body,
      brushes.muted
    )
  }
  const share = Math.min(1, frame.reach / (replay.path.length - 1))
  canvas.drawRect({ x: EDGE, y: 1090, width: INNER, height: 6 }, brushes.track)
  canvas.drawRect(
    { x: EDGE, y: 1090, width: INNER * share, height: 6 },
    brushes.accent
  )
  drawFigure(
    canvas,
    brushes,
    words.distance,
    format.distance(frame.distanceM),
    EDGE
  )
  if (frame.altM !== null)
    drawFigure(
      canvas,
      brushes,
      words.altitude,
      format.altitude(frame.altM),
      MIDDLE
    )
}

const drawFigure = (
  canvas: SkCanvas,
  brushes: Brushes,
  label: string,
  value: string,
  x: number
) => {
  const maxWidth = INNER / 2 - 12
  writeText(
    canvas,
    value,
    { x, y: 1166, maxWidth },
    brushes.font.stat,
    brushes.ink
  )
  writeText(
    canvas,
    label,
    { x, y: 1200, maxWidth },
    brushes.font.label,
    brushes.muted
  )
}

const drawStop = (
  { canvas, brushes, frame }: Overlay,
  stop: SceneStop,
  photo: SkImage | null
) => {
  const appear = smooth(
    Math.min(1, frame.stopProgress * 6, (1 - frame.stopProgress) * 6)
  )
  const height = photo ? PHOTO.height + 120 : 120
  const y = PHOTO.y + (photo ? 0 : 150)
  const centerY = y + height / 2
  canvas.save()
  canvas.translate(MIDDLE, centerY)
  canvas.scale(appear, appear)
  canvas.translate(-MIDDLE, -centerY)
  canvas.save()
  canvas.clipRRect(
    {
      rect: { x: PHOTO.x, y, width: PHOTO.width, height },
      rx: CORNER,
      ry: CORNER,
    },
    ClipOp.Intersect,
    true
  )
  canvas.drawRect({ x: PHOTO.x, y, width: PHOTO.width, height }, brushes.card)
  if (photo) {
    brushes.image.setAlphaf(1)
    canvas.drawImageRectOptions(
      photo,
      coverCrop(photo.width(), photo.height()),
      { x: PHOTO.x, y, width: PHOTO.width, height: PHOTO.height },
      FilterMode.Linear,
      MipmapMode.None,
      brushes.image
    )
  }
  canvas.restore()
  const place = { x: PHOTO.x + 28, maxWidth: PHOTO.width - 56 }
  writeText(
    canvas,
    stop.name,
    { ...place, y: y + height - 66 },
    brushes.font.body,
    brushes.ink
  )
  writeText(
    canvas,
    stop.detail,
    { ...place, y: y + height - 28 },
    brushes.font.label,
    brushes.muted
  )
  canvas.restore()
}

const drawEnding = (
  { canvas, brushes, scene }: Overlay,
  outroShare: number
) => {
  const appear = smooth(Math.max(0, Math.min(1, (outroShare - 0.35) * 3)))
  if (appear <= 0) return
  brushes.veil.setAlphaf(0.88 * appear)
  canvas.save()
  canvas.translate(0, (1 - appear) * 60)
  const rows = Math.ceil(scene.stats.length / 2)
  const top = 1180 - rows * 118 - 84
  canvas.drawRRect(
    {
      rect: { x: 24, y: top, width: VIDEO.width - 48, height: 1200 - top },
      rx: CORNER,
      ry: CORNER,
    },
    brushes.veil
  )
  if (appear > 0.5)
    scene.stats.forEach((stat, index) => {
      const x = index % 2 === 0 ? EDGE + 8 : MIDDLE + 8
      const y = top + 84 + Math.floor(index / 2) * 118
      const maxWidth = INNER / 2 - 24
      writeText(
        canvas,
        stat.value,
        { x, y, maxWidth },
        brushes.font.stat,
        brushes.ink
      )
      writeText(
        canvas,
        stat.label,
        { x, y: y + 34, maxWidth },
        brushes.font.label,
        brushes.muted
      )
    })
  if (appear > 0.5)
    writeText(
      canvas,
      scene.words.madeWith,
      { x: EDGE + 8, y: 1172, maxWidth: INNER },
      brushes.font.label,
      brushes.accent
    )
  canvas.restore()
}

const drawFooter = ({ canvas, brushes, scene }: Overlay, hasMap: boolean) => {
  writeText(
    canvas,
    scene.words.brand.toUpperCase(),
    { x: VIDEO.width - EDGE, y: 1250, maxWidth: 200, align: 'right' },
    brushes.font.brand,
    brushes.ink
  )
  if (hasMap)
    writeText(
      canvas,
      scene.words.attribution,
      { x: EDGE, y: 1246, maxWidth: 420 },
      brushes.font.small,
      brushes.muted
    )
}

const smooth = (share: number) => share * share * (3 - 2 * share)

const coverCrop = (width: number, height: number) => {
  const ratio = PHOTO.width / PHOTO.height
  const cropWidth = Math.min(width, height * ratio)
  const cropHeight = cropWidth / ratio
  return {
    x: (width - cropWidth) / 2,
    y: (height - cropHeight) / 2,
    width: cropWidth,
    height: cropHeight,
  }
}
