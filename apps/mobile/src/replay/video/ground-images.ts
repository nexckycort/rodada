import { StaticMapImageManager } from '@maplibre/maplibre-react-native'
import { zoomForSpan } from '@rodada/core'
import type { SkImage } from '@shopify/react-native-skia'
import { File } from 'expo-file-system'
import { PixelRatio } from 'react-native'
import { MAP_STYLES } from '../../map/ride-map-props'
import {
  type GroundPlan,
  type GroundTile,
  MAX_TILES_IN_VIEW,
  tileCenter,
} from './ground-tiles'
import { withoutLabels } from './map-style'
import { readImage } from './read-image'
import { within } from './within'

const TILE_PX = 1024
const OVERVIEW_PX = 1536
const CREDIT_MARGIN = 48
const STYLE_WAIT_MS = 8000
const TILE_WAIT_MS = 12_000
const MAX_FAILURES_IN_A_ROW = 2

export type GroundImages = {
  readonly overview: SkImage | null
  readonly complete: boolean
  prepare(tiles: readonly GroundTile[]): Promise<void>
  imageOf(tile: GroundTile): SkImage | null
  dispose(): void
}

export const loadGround = async (
  plan: GroundPlan,
  signal: AbortSignal,
  onProgress: (share: number) => void
): Promise<GroundImages> => {
  const files = await photographTiles(plan, signal, onProgress)
  const overviewFile = files.get(plan.overview.id)
  const overview = overviewFile
    ? await readImage(overviewFile).catch(() => null)
    : null
  const cache = new Map<string, SkImage | null>()
  const drop = (id: string) => {
    cache.get(id)?.dispose()
    cache.delete(id)
  }
  return {
    overview,
    complete: files.size > plan.tiles.length,
    prepare: async (tiles) => {
      const needed = new Set(tiles.map((tile) => tile.id))
      const missing = tiles.filter((tile) => !cache.has(tile.id))
      if (cache.size + missing.length > MAX_TILES_IN_VIEW)
        [...cache.keys()].filter((id) => !needed.has(id)).forEach(drop)
      await Promise.all(
        missing.map(async (tile) => {
          const uri = files.get(tile.id)
          cache.set(
            tile.id,
            uri ? await readImage(uri).catch(() => null) : null
          )
        })
      )
    },
    imageOf: (tile) => cache.get(tile.id) ?? null,
    dispose: () => {
      ;[...cache.keys()].forEach(drop)
      overview?.dispose()
      files.forEach(remove)
    },
  }
}

const photographTiles = async (
  plan: GroundPlan,
  signal: AbortSignal,
  onProgress: (share: number) => void
) => {
  const queue = [plan.overview, ...plan.tiles]
  const files = new Map<string, string>()
  const style = await mapStyle()
  const photographFrom = async (
    index: number,
    failures: number
  ): Promise<void> => {
    const tile = queue[index]
    if (!tile || signal.aborted || failures >= MAX_FAILURES_IN_A_ROW) return
    const uri = await photograph(tile, style).catch(() => null)
    if (uri !== null) files.set(tile.id, uri)
    onProgress((index + 1) / queue.length)
    return photographFrom(index + 1, uri === null ? failures + 1 : 0)
  }
  await photographFrom(0, 0)
  return files
}

const sizeOf = (tile: GroundTile) =>
  Math.round(
    (tile.id === 'overview' ? OVERVIEW_PX : TILE_PX) / PixelRatio.get()
  )

export const withoutCredit = (tile: GroundTile, image: SkImage) => {
  const size = sizeOf(tile)
  const share = CREDIT_MARGIN / (size + 2 * CREDIT_MARGIN)
  return {
    x: image.width() * share,
    y: image.height() * share,
    width: image.width() * (1 - 2 * share),
    height: image.height() * (1 - 2 * share),
  }
}

const photograph = (tile: GroundTile, style: string) => {
  const size = sizeOf(tile)
  return within(
    StaticMapImageManager.createImage({
      mapStyle: style,
      center: tileCenter(tile),
      zoom: Math.max(0, zoomForSpan(tile.span, size)),
      width: size + 2 * CREDIT_MARGIN,
      height: size + 2 * CREDIT_MARGIN,
      output: 'file',
      logo: false,
    }),
    TILE_WAIT_MS
  )
}

const mapStyle = () =>
  within(
    fetch(MAP_STYLES.dark).then((response) => {
      if (!response.ok) throw new Error(`Map style: ${response.status}`)
      return response.text()
    }),
    STYLE_WAIT_MS
  )
    .then(withoutLabels)
    .catch(() => MAP_STYLES.dark)

const remove = (uri: string) => {
  const file = new File(uri)
  if (file.exists) file.delete()
}
