import {
  Camera,
  type CameraStop,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
} from '@maplibre/maplibre-react-native'
import type { LatLon, TrackSegment } from '@rodada/core'
import { Text, View } from 'react-native'
import { RiderPin } from '../groups/rider-pin'
import { strings } from '../i18n/strings'
import { OrderPin, StopPin } from '../stops/stop-pin'
import { createStyles, useColors, useThemeName } from '../theme/use-theme'
import type { Bounds } from './geo'
import {
  MAP_STYLES,
  type MapRider,
  type MapStop,
  type RideMapProps,
} from './ride-map-props'

const LINE_LAYOUT = { 'line-cap': 'round', 'line-join': 'round' } as const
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
  bottomInset = 0,
  androidView = 'surface',
  onPress,
  onStopPress,
  style,
}: RideMapProps) {
  const styles = useStyles()
  const colors = useColors()
  const theme = useThemeName()
  return (
    <View style={[styles.container, style]}>
      <Map
        androidView={androidView}
        style={styles.map}
        mapStyle={MAP_STYLES[theme]}
        attribution
        attributionPosition={{ bottom: bottomInset + 6, right: 6 }}
        contentInset={{ top: 0, left: 0, right: 0, bottom: bottomInset }}
        logo={false}
        compass={false}
        onPress={(event) => {
          const [lon, lat] = event.nativeEvent.lngLat
          onPress?.({ lat, lon })
        }}
      >
        <Camera {...cameraStop(livePosition, followUser, bounds)} />
        <PlanLine points={plan} />
        <GeoJSONSource id='gaps' data={lines(segments, 'gap')}>
          <Layer
            id='gap-line'
            type='line'
            layout={LINE_LAYOUT}
            paint={{
              'line-color': colors.routeGap,
              'line-width': 3,
              'line-dasharray': [1.5, 1.5],
            }}
          />
        </GeoJSONSource>
        <GeoJSONSource
          id='route'
          data={lines(segments, 'recorded')}
          lineMetrics
        >
          <Layer
            id='route-glow'
            type='line'
            layout={LINE_LAYOUT}
            paint={{
              'line-color': colors.routeGlow,
              'line-width': 15,
            }}
          />
          <Layer
            id='route-casing'
            type='line'
            layout={LINE_LAYOUT}
            paint={{
              'line-color': colors.routeCasing,
              'line-width': 8,
            }}
          />
          <Layer
            id='route-line'
            type='line'
            layout={LINE_LAYOUT}
            paint={{
              'line-gradient': [
                'interpolate',
                ['linear'],
                ['line-progress'],
                0,
                colors.route,
                1,
                colors.routeEnd,
              ],
              'line-width': 5,
            }}
          />
        </GeoJSONSource>
        {livePosition ? (
          <GeoJSONSource
            id='live'
            data={{
              type: 'Point',
              coordinates: [livePosition.lon, livePosition.lat],
            }}
          >
            <Layer
              id='live-halo'
              type='circle'
              paint={{ 'circle-radius': 19, 'circle-color': colors.routeGlow }}
            />
            <Layer
              id='live-dot'
              type='circle'
              paint={{
                'circle-radius': 9,
                'circle-color': colors.routeEnd,
                'circle-stroke-color': colors.routeCasing,
                'circle-stroke-width': 3,
              }}
            />
          </GeoJSONSource>
        ) : null}
        {stops.map((stop) => (
          <Marker
            key={stop.id}
            id={stop.id}
            lngLat={[stop.lon, stop.lat]}
            onPress={() => onStopPress?.(stop.id)}
          >
            {stop.order === undefined ? (
              <StopPin kind={stop.kind} />
            ) : (
              <OrderPin order={stop.order} />
            )}
          </Marker>
        ))}
        {riders.map((rider) => (
          <Marker
            key={rider.id}
            id={rider.id}
            lngLat={[rider.lon, rider.lat]}
            anchor='bottom'
          >
            <RiderPin
              name={rider.name}
              initials={rider.initials}
              detail={rider.detail}
            />
          </Marker>
        ))}
      </Map>
      <Text
        pointerEvents='none'
        style={[styles.attribution, { bottom: bottomInset + 6 }]}
      >
        {strings.common.map.attribution}
      </Text>
    </View>
  )
}

function PlanLine({ points }: { points: readonly LatLon[] }) {
  const colors = useColors()
  return (
    <GeoJSONSource
      id='plan'
      data={lines([{ kind: 'recorded', points }], 'recorded')}
    >
      <Layer
        id='plan-casing'
        type='line'
        layout={LINE_LAYOUT}
        paint={{ 'line-color': colors.stopForeground, 'line-width': 10 }}
      />
      <Layer
        id='plan-line'
        type='line'
        layout={LINE_LAYOUT}
        paint={{ 'line-color': colors.stop, 'line-width': 6 }}
      />
    </GeoJSONSource>
  )
}

const lines = (
  segments: readonly TrackSegment[],
  kind: TrackSegment['kind']
): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features: segments
    .filter((segment) => segment.kind === kind && segment.points.length > 1)
    .map((segment) => ({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: segment.points.map((point) => [point.lon, point.lat]),
      },
    })),
})

const COLOMBIA: CameraStop = { center: [-74.1, 4.6], zoom: 4.5 }

const cameraStop = (
  livePosition: LatLon | null,
  followUser: boolean,
  bounds: Bounds | null
): CameraStop => {
  if (followUser && livePosition)
    return {
      center: [livePosition.lon, livePosition.lat],
      zoom: 16,
      duration: 600,
      easing: 'ease',
    }
  if (bounds)
    return {
      bounds: [bounds.minLon, bounds.minLat, bounds.maxLon, bounds.maxLat],
      padding: { top: 48, right: 48, bottom: 48, left: 48 },
      duration: 0,
    }
  return COLOMBIA
}

const useStyles = createStyles((colors) => ({
  container: { overflow: 'hidden', backgroundColor: colors.muted },
  map: { flex: 1 },
  attribution: {
    position: 'absolute',
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 10,
    color: colors.foreground,
    backgroundColor: colors.card,
    opacity: 0.85,
  },
}))
