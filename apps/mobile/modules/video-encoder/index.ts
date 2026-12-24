import { type NativeModule, requireNativeModule } from 'expo'

export type VideoOptions = {
  readonly uri: string
  readonly width: number
  readonly height: number
  readonly fps: number
  readonly bitRate: number
}

declare class VideoEncoderModule extends NativeModule {
  start(options: VideoOptions): Promise<void>
  pushFrame(bgra: Uint8Array): void
  encodeFrame(): Promise<void>
  finish(): Promise<void>
  cancel(): Promise<void>
  readonly canSaveToGallery: boolean
  saveToGallery(uri: string, name: string): Promise<void>
  shrinkPhoto(uri: string, outputUri: string, maxPx: number): Promise<void>
}

export const videoEncoder =
  requireNativeModule<VideoEncoderModule>('RodadaVideoEncoder')
