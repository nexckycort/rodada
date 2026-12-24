import type { LatLon, TrackSegment } from '@rodada/core'
import type { Palette } from '@rodada/theme'
import { AppleMaps } from 'expo-maps'
import { View } from 'react-native'
import { APPLE_STOP_ICONS } from '../stops/stop-kind'
import { createStyles, useColors, useThemeName } from '../theme/use-theme'
import { centerOf, zoomForBounds } from './geo'
import type { MapRider, MapStop, RideMapProps } from './ride-map-props'

const NO_PLAN: readonly LatLon[] = []
const NO_STOPS: readonly MapStop[] = []
const NO_RIDERS: readonly MapRider[] = []

export function RideMap({
  segments,
  plan = NO_PLAN,
  stops = NO_STOPS,
  riders = NO_RIDERS,
  livePosition = null,
  followUser = false,
  bounds = null,
  onPress,
  onStopPress,
  style,
}: RideMapProps) {
  const styles = useStyles()
  const colors = useColors()
  const theme = useThemeName()
  const center =
    followUser && livePosition ? livePosition : bounds ? centerOf(bounds) : null
  return (
    <View style={[styles.container, style]}>
      <AppleMaps.View
        style={styles.map}
        colorScheme={
          theme === 'dark'
            ? AppleMaps.MapColorScheme.DARK
            : AppleMaps.MapColorScheme.LIGHT
        }
        cameraPosition={
          center
            ? {
                coordinates: { latitude: center.lat, longitude: center.lon },
                zoom: followUser || !bounds ? 16 : zoomForBounds(bounds),
              }
            : undefined
        }
        uiSettings={{ compassEnabled: false, myLocationButtonEnabled: false }}
        properties={{ isMyLocationEnabled: followUser }}
        polylines={[
          ...planLines(plan, colors),
          ...polylines(segments, 'gap', colors.routeGap, 3),
          ...polylines(segments, 'recorded', colors.routeGlow, 14),
          ...polylines(segments, 'recorded', colors.routeCasing, 8),
          ...polylines(segments, 'recorded', colors.route, 5),
        ]}
        markers={[
          ...stops.map((stop) => ({
            id: stop.id,
            coordinates: { latitude: stop.lat, longitude: stop.lon },
            systemImage:
              stop.order === undefined
                ? APPLE_STOP_ICONS[stop.kind ?? 'untagged']
                : `${stop.order}.circle.fill`,
            tintColor: colors.stop,
          })),
          ...riders.map((rider) => ({
            id: rider.id,
            coordinates: { latitude: rider.lat, longitude: rider.lon },
            monogram: rider.initials,
            title: `${rider.name} · ${rider.detail}`,
            tintColor: colors.stop,
          })),
        ]}
        circles={
          livePosition && !followUser
            ? [
                {
                  id: 'live',
                  center: {
                    latitude: livePosition.lat,
                    longitude: livePosition.lon,
                  },
                  radius: 8,
                  color: colors.stop,
                  lineColor: colors.routeCasing,
                  lineWidth: 3,
                },
              ]
            : []
        }
        onMapClick={({ coordinates }) => {
          const { latitude, longitude } = coordinates
          if (latitude !== undefined && longitude !== undefined)
            onPress?.({ lat: latitude, lon: longitude })
        }}
        onMarkerClick={(marker) => {
          if (marker.id) onStopPress?.(marker.id)
        }}
      />
    </View>
  )
}

const planLines = (points: readonly LatLon[], colors: Palette) => {
  const plan = [{ kind: 'recorded', points }] as const
  return [
    ...polylines(plan, 'recorded', colors.stopForeground, 10),
    ...polylines(plan, 'recorded', colors.stop, 6),
  ]
}

const polylines = (
  segments: readonly TrackSegment[],
  kind: TrackSegment['kind'],
  color: string,
  width: number
) =>
  segments
    .filter((segment) => segment.kind === kind && segment.points.length > 1)
    .map((segment, index) => ({
      id: `${kind}-${width}-${index}`,
      color,
      width,
      coordinates: segment.points.map((point) => ({
        latitude: point.lat,
        longitude: point.lon,
      })),
    }))

const useStyles = createStyles((colors) => ({
  container: { overflow: 'hidden', backgroundColor: colors.muted },
  map: { flex: 1 },
}))
