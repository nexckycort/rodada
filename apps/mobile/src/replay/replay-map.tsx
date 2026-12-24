import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  Layer,
  Map,
} from '@maplibre/maplibre-react-native'
import {
  mercatorSpan,
  type ReplayCamera,
  replayAt,
  type Stop,
  zoomForSpan,
} from '@rodada/core'
import { useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { MAP_STYLES } from '../map/ride-map-props'
import { createStyles, useColors, useThemeName } from '../theme/use-theme'
import { type PlaybackState, RATE_VALUES } from './playback-state'
import { pointsAt, routeLines } from './route-lines'
import {
  useAutoplay,
  useFrame,
  usePlayback,
  usePlaybackState,
} from './use-playback'

const LINE = { 'line-cap': 'round', 'line-join': 'round' } as const
const CAMERA_EVERY_MS = 100
const CAMERA_EASE_MS = 160
const TRAIL_PER_SECOND = 10
const TRAIL_LEAD_S = 0.2
const GIVE_UP_ON_MAP_MS = 10_000

export function ReplayMap({
  stops,
  height,
}: {
  stops: readonly Stop[]
  height: number
}) {
  const styles = useStyles()
  const colors = useColors()
  const theme = useThemeName()
  const { replay } = usePlayback()
  const [width, setWidth] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading'
  )
  const plain = {
    version: 8 as const,
    sources: {},
    layers: [
      {
        id: 'background',
        type: 'background' as const,
        paint: { 'background-color': colors.muted },
      },
    ],
  }
  useAutoplay(status !== 'loading')
  const settle = (next: 'ready' | 'failed') =>
    setStatus((current) => (current === 'loading' ? next : current))
  useEffect(() => {
    if (status !== 'loading') return undefined
    const timer = setTimeout(() => setStatus('failed'), GIVE_UP_ON_MAP_MS)
    return () => clearTimeout(timer)
  }, [status])
  return (
    <View
      style={[styles.container, { height }]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View
        accessible
        accessibilityRole='image'
        accessibilityLabel={strings.replay.mapLabel}
        style={styles.map}
      >
        {width > 0 ? (
          <Map
            androidView='texture'
            style={styles.map}
            mapStyle={status === 'failed' ? plain : MAP_STYLES[theme]}
            attribution={false}
            logo={false}
            compass={false}
            dragPan={false}
            touchZoom={false}
            doubleTapZoom={false}
            doubleTapHoldZoom={false}
            touchRotate={false}
            touchPitch={false}
            onDidFinishLoadingStyle={() => settle('ready')}
            onDidFailLoadingMap={() => settle('failed')}
          >
            <FollowCamera width={width} ready={status !== 'loading'} />
            <GeoJSONSource
              id='replay-ahead'
              data={routeLines(replay.path, false)}
            >
              <Layer
                id='replay-ahead-line'
                type='line'
                layout={LINE}
                paint={{
                  'line-color': colors.routeGap,
                  'line-width': 3,
                  'line-opacity': 0.5,
                }}
              />
            </GeoJSONSource>
            <Trail />
            <GeoJSONSource id='replay-stops' data={pointsAt(stops)}>
              <Layer
                id='replay-stops-dot'
                type='circle'
                paint={{
                  'circle-radius': 7,
                  'circle-color': colors.stop,
                  'circle-stroke-color': colors.routeCasing,
                  'circle-stroke-width': 3,
                }}
              />
            </GeoJSONSource>
          </Map>
        ) : null}
        <BikeDot />
      </View>
      <Text pointerEvents='none' style={styles.attribution}>
        {strings.common.map.attribution}
      </Text>
      {status === 'failed' ? (
        <Text accessibilityLiveRegion='polite' style={styles.notice}>
          {strings.replay.noMap}
        </Text>
      ) : null}
    </View>
  )
}

function FollowCamera({ width, ready }: { width: number; ready: boolean }) {
  const { replay, store } = usePlayback()
  const camera = useRef<CameraRef>(null)
  useEffect(() => {
    if (!ready) return undefined
    const sent = { at: 0 }
    const move = (state: PlaybackState) => {
      const now = performance.now()
      if (state.playing && now - sent.at < CAMERA_EVERY_MS) return
      sent.at = now
      if (!state.playing) {
        camera.current?.jumpTo(
          cameraView(replayAt(replay, state.timeS).camera, width)
        )
        return
      }
      const leadS = (CAMERA_EASE_MS / 1000) * RATE_VALUES[state.rate]
      camera.current?.easeTo({
        ...cameraView(replayAt(replay, state.timeS + leadS).camera, width),
        duration: CAMERA_EASE_MS,
        easing: 'linear',
      })
    }
    move(store.getState())
    return store.subscribe(move)
  }, [ready, replay, store, width])
  return (
    <Camera
      ref={camera}
      initialViewState={cameraView(replay.overview, width)}
    />
  )
}

const cameraView = (camera: ReplayCamera, width: number) => ({
  center: [camera.center.lon, camera.center.lat] as [number, number],
  zoom: zoomForSpan(mercatorSpan(camera.acrossM, camera.center.lat), width),
  bearing: ((camera.heading % 360) + 360) % 360,
  pitch: camera.pitch,
})

function Trail() {
  const colors = useColors()
  const { replay } = usePlayback()
  const playing = usePlaybackState((state) => state.playing)
  const rate = usePlaybackState((state) => state.rate)
  const frame = useFrame(
    TRAIL_PER_SECOND,
    playing ? TRAIL_LEAD_S * RATE_VALUES[rate] : 0
  )
  const flying = frame.phase !== 'intro' && frame.phase !== 'outro'
  const last = Math.floor(frame.reach)
  const done = [
    ...replay.path.slice(0, last + 1),
    { ...frame.point, gap: replay.path[last + 1]?.gap ?? false },
  ]
  return (
    <>
      <GeoJSONSource id='replay-gaps' data={routeLines(done, true)}>
        <Layer
          id='replay-gaps-line'
          type='line'
          layout={LINE}
          paint={{
            'line-color': colors.routeGap,
            'line-width': 3,
            'line-dasharray': [1.5, 1.5],
          }}
        />
      </GeoJSONSource>
      <GeoJSONSource id='replay-done' data={routeLines(done, false)}>
        <Layer
          id='replay-done-casing'
          type='line'
          layout={LINE}
          paint={{ 'line-color': colors.routeCasing, 'line-width': 9 }}
        />
        <Layer
          id='replay-done-line'
          type='line'
          layout={LINE}
          paint={{ 'line-color': colors.route, 'line-width': 5 }}
        />
      </GeoJSONSource>
      <GeoJSONSource
        id='replay-ends'
        data={pointsAt(flying ? [] : [frame.point])}
      >
        <Layer
          id='replay-ends-dot'
          type='circle'
          paint={{
            'circle-radius': 6,
            'circle-color': colors.routeEnd,
            'circle-stroke-color': colors.routeCasing,
            'circle-stroke-width': 3,
          }}
        />
      </GeoJSONSource>
    </>
  )
}

function BikeDot() {
  const styles = useStyles()
  const { phase } = useFrame(TRAIL_PER_SECOND)
  if (phase === 'intro' || phase === 'outro') return null
  return (
    <View pointerEvents='none' style={styles.center}>
      <View style={styles.halo}>
        <View style={styles.dot} />
      </View>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  container: {
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.muted,
  },
  map: { flex: 1 },
  center: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.routeGlow,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 4,
    borderColor: colors.routeCasing,
    backgroundColor: colors.routeEnd,
  },
  attribution: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 10,
    color: colors.foreground,
    backgroundColor: colors.card,
    opacity: 0.85,
  },
  notice: {
    ...font.label,
    position: 'absolute',
    top: space.sm,
    left: space.sm,
    right: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
    textAlign: 'center',
    color: colors.foreground,
    backgroundColor: colors.card,
  },
}))
