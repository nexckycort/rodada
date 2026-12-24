import type { LatLon, StopKind, TrackSegment } from '@rodada/core'
import type { StyleProp, ViewStyle } from 'react-native'
import type { Bounds } from './geo'

export type MapStop = {
  readonly id: string
  readonly lat: number
  readonly lon: number
  readonly kind: StopKind | null
  readonly order?: number
}

export type RideMapProps = {
  segments: readonly TrackSegment[]
  plan?: readonly LatLon[]
  stops?: readonly MapStop[]
  livePosition?: LatLon | null
  followUser?: boolean
  bounds?: Bounds | null
  bottomInset?: number
  androidView?: 'surface' | 'texture'
  onPress?: (point: LatLon) => void
  onStopPress?: (stopId: string) => void
  style?: StyleProp<ViewStyle>
}

export const MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const
