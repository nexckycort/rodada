import type { LatLon } from '@rodada/core'
import { type NativeModule, requireOptionalNativeModule } from 'expo'
import type { CarSnapshot } from './snapshot'

export type CarPalette = {
  readonly style: string
  readonly card: string
  readonly foreground: string
  readonly muted: string
  readonly route: string
  readonly routeCasing: string
  readonly rider: string
  readonly riderCasing: string
}

export type CarAction = {
  readonly type: string
  readonly value: string | null
}

declare class RodadaCar extends NativeModule<{
  onAction: (action: CarAction) => void
}> {
  isConnected(): boolean
  attach(): void
  configure(config: {
    readonly texts: Record<string, string>
    readonly light: CarPalette
    readonly dark: CarPalette
    readonly language: string
  }): void
  show(snapshot: CarSnapshot): void
  draw(lonLat: readonly number[]): void
  list(
    routes: readonly {
      readonly id: string
      readonly name: string
      readonly detail: string
    }[]
  ): void
  toast(text: string): void
  position(): LatLon | null
  startRide(): boolean
  say(text: string): boolean
  hush(): void
}

export const carNative = requireOptionalNativeModule<RodadaCar>('RodadaCar')
