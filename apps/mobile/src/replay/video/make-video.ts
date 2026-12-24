import { REPLAY_FPS, type ReplayFrame } from '@rodada/core'
import {
  AlphaType,
  ColorType,
  type SkImage,
  Skia,
  type SkSurface,
} from '@shopify/react-native-skia'
import { Directory, File, Paths } from 'expo-file-system'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { AppState } from 'react-native'
import { videoEncoder } from '../../../modules/video-encoder'
import { useRecorder } from '../../recording/recorder'
import { type Brushes, loadBrushes } from './brushes'
import { drawGround, routeOf } from './draw-ground'
import { drawOverlay } from './draw-overlay'
import { type GroundImages, loadGround } from './ground-images'
import { isNear, planGround, tilesToDraw, VIDEO } from './ground-tiles'
import { readImage } from './read-image'
import type { VideoScene } from './scene'

const BIT_RATE = 5_000_000
const PHOTO_PX = 720
const KEEP_AWAKE = 'rodada-video'

const PIXELS = {
  width: VIDEO.width,
  height: VIDEO.height,
  colorType: ColorType.BGRA_8888,
  alphaType: AlphaType.Premul,
}

export type VideoProgress = {
  readonly stage: 'preparing' | 'drawing'
  readonly share: number
}

export type FinishedVideo = {
  readonly uri: string
  readonly hasMap: boolean
}

export class VideoCancelledError extends Error {
  constructor() {
    super('video-cancelled')
    this.name = 'VideoCancelledError'
  }
}

export class RecordingInProgressError extends Error {
  constructor() {
    super('recording-in-progress')
    this.name = 'RecordingInProgressError'
  }
}

export const makeVideo = async (
  scene: VideoScene,
  fileName: string,
  signal: AbortSignal,
  onProgress: (progress: VideoProgress) => void
): Promise<FinishedVideo> => {
  assertMayContinue(signal)
  const folder = emptyFolder()
  const output = new File(folder, `${fileName}.mp4`)
  await activateKeepAwakeAsync(KEEP_AWAKE)
  try {
    const plan = planGround(scene.replay)
    const brushes = await loadBrushes()
    const ground = await loadGround(plan, signal, (share) =>
      onProgress({ stage: 'preparing', share })
    )
    try {
      await videoEncoder.start({
        uri: output.uri,
        ...VIDEO,
        fps: REPLAY_FPS,
        bitRate: BIT_RATE,
      })
      await drawFrames({
        scene,
        plan,
        brushes,
        ground,
        folder,
        signal,
        onProgress,
      })
      await videoEncoder.finish()
    } catch (error) {
      await videoEncoder.cancel()
      throw error
    } finally {
      ground.dispose()
    }
    return { uri: output.uri, hasMap: ground.overview !== null }
  } finally {
    await deactivateKeepAwake(KEEP_AWAKE)
  }
}

const drawFrames = async ({
  scene,
  plan,
  brushes,
  ground,
  folder,
  signal,
  onProgress,
}: {
  scene: VideoScene
  plan: ReturnType<typeof planGround>
  brushes: Brushes
  ground: GroundImages
  folder: Directory
  signal: AbortSignal
  onProgress: (progress: VideoProgress) => void
}) => {
  const surface =
    Skia.Surface.MakeOffscreen(VIDEO.width, VIDEO.height) ??
    Skia.Surface.Make(VIDEO.width, VIDEO.height)
  if (!surface) throw new Error('No surface to draw the video')
  const canvas = surface.getCanvas()
  const pixels = new Uint8Array(VIDEO.width * VIDEO.height * 4)
  const route = routeOf(scene)
  const { frames } = scene.replay
  const outroAt = frames.findIndex((frame) => frame.phase === 'outro')
  const photos = createPhotos(scene, folder)
  const drawFrom = async (index: number): Promise<void> => {
    const frame = frames[index]
    if (!frame) return
    await whileInBackground()
    assertMayContinue(signal)
    const tiles = isNear(scene.replay, frame.camera)
      ? tilesToDraw(plan.tiles, frame.camera)
      : []
    await ground.prepare(tiles)
    const photo = await photos.at(frame)
    drawGround({
      canvas,
      brushes,
      scene,
      frame,
      route,
      ground,
      overview: plan.overview,
      tiles,
    })
    drawOverlay({
      canvas,
      brushes,
      scene,
      frame,
      photo,
      hasMap: ground.overview !== null,
      outroShare:
        outroAt >= 0 && index > outroAt
          ? (index - outroAt) / (frames.length - 1 - outroAt)
          : 0,
    })
    videoEncoder.pushFrame(readFrame(surface, pixels))
    await videoEncoder.encodeFrame()
    if (index % REPLAY_FPS === 0)
      onProgress({ stage: 'drawing', share: index / frames.length })
    return drawFrom(index + 1)
  }
  try {
    await drawFrom(0)
  } finally {
    photos.dispose()
    surface.dispose()
  }
}

type PixelReader = {
  readPixels(
    x: number,
    y: number,
    info: typeof PIXELS,
    target: Uint8Array
  ): Float32Array | Uint8Array | null
}

const readFrame = (surface: SkSurface, target: Uint8Array) => {
  surface.flush()
  const image = surface.makeImageSnapshot()
  const reader: PixelReader = image
  const read = reader.readPixels(0, 0, PIXELS, target)
  image.dispose()
  if (!(read instanceof Uint8Array))
    throw new Error('The drawn frame could not be read')
  return read
}

const createPhotos = (scene: VideoScene, folder: Directory) => {
  const current: { stopId: string | null; image: SkImage | null } = {
    stopId: null,
    image: null,
  }
  const dispose = () => {
    current.image?.dispose()
    current.image = null
  }
  return {
    dispose,
    at: async (frame: ReplayFrame) => {
      if (frame.stopId === current.stopId) return current.image
      dispose()
      current.stopId = frame.stopId
      const uri =
        scene.stops.find((stop) => stop.id === frame.stopId)?.photoUri ?? null
      if (uri !== null)
        current.image = await smallPhoto(uri, folder).catch(() => null)
      return current.image
    },
  }
}

const smallPhoto = async (uri: string, folder: Directory) => {
  const small = new File(folder, 'photo.jpg')
  await videoEncoder.shrinkPhoto(uri, small.uri, PHOTO_PX)
  return readImage(small.uri)
}

const emptyFolder = () => {
  const folder = new Directory(Paths.cache, 'ride-video')
  if (folder.exists) folder.delete()
  folder.create({ intermediates: true, idempotent: true })
  return folder
}

const assertMayContinue = (signal: AbortSignal) => {
  if (signal.aborted) throw new VideoCancelledError()
  if (useRecorder.getState().status !== 'idle')
    throw new RecordingInProgressError()
}

const whileInBackground = () =>
  AppState.currentState === 'background'
    ? new Promise<void>((resolve) => {
        const subscription = AppState.addEventListener('change', (state) => {
          if (state === 'background') return
          subscription.remove()
          resolve()
        })
      })
    : undefined
