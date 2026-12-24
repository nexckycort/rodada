import { elevation } from '@rodada/theme'
import { useQuery } from '@tanstack/react-query'
import { useKeepAwake } from 'expo-keep-awake'
import * as Location from 'expo-location'
import { Stack } from 'expo-router'
import { useState } from 'react'
import {
  Platform,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { StartFromNotice } from '../auto-ride/start-from-notice'
import { SurfaceWash } from '../components/ui/surface-wash'
import { font, radius, space } from '../components/ui/tokens'
import { Wordmark } from '../components/ui/wordmark'
import { GroupBanner } from '../groups/group-banner'
import { useGroupRiders, useMeetingStops } from '../groups/use-group-riders'
import { formatClock } from '../i18n/format'
import { strings } from '../i18n/strings'
import { LiveBanner } from '../live/live-banner'
import { RideMap } from '../map/ride-map'
import { useRecorder } from '../recording/recorder'
import { RoutePanel } from '../routes/follow-banner'
import { useFollow } from '../routes/follow-store'
import { useKeepScreenOn } from '../settings/keep-awake-queries'
import { useFormat } from '../settings/use-format'
import { createStyles } from '../theme/use-theme'
import { LivePanel } from './live-panel'
import { BackButton, MapActions } from './map-actions'
import { RecordControls } from './record-controls'
import { Speedometer } from './speedometer'
import { StatusBadge } from './status-badge'

export function RecordView() {
  const styles = useStyles()
  const [panelHeight, setPanelHeight] = useState(0)
  const window = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const landscape = window.width > window.height
  const underPanel = Platform.OS === 'android' && !landscape
  return (
    <View style={[styles.screen, landscape ? styles.landscape : null]}>
      <Stack.Screen options={{ headerShown: !landscape }} />
      <RecordingWakeLock />
      <StartFromNotice />
      <RecordingMap
        style={underPanel ? styles.fullMap : styles.map}
        bottomInset={underPanel ? panelHeight + space.sm : 0}
      />
      <View
        pointerEvents='box-none'
        style={[
          styles.top,
          landscape
            ? {
                top: insets.top + space.md,
                left: insets.left + space.lg,
                right: insets.right + SIDE_PANEL_WIDTH + space.xl,
              }
            : null,
        ]}
      >
        {landscape ? (
          <BackButton />
        ) : (
          <View style={styles.brandPlate}>
            <Wordmark />
          </View>
        )}
        <MapActions />
      </View>
      {landscape ? (
        <View
          pointerEvents='box-none'
          style={[
            styles.mapBanner,
            {
              bottom: insets.bottom + space.xxl,
              left: insets.left + space.lg,
              right: insets.right + SIDE_PANEL_WIDTH + space.xl,
            },
          ]}
        >
          <LiveBanner />
          <RoutePanel />
          <GroupBanner />
        </View>
      ) : null}
      <View
        onLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
        style={[
          styles.panel,
          underPanel ? styles.floating : null,
          landscape
            ? {
                width: SIDE_PANEL_WIDTH,
                marginTop: insets.top + space.sm,
                marginRight: insets.right + space.sm,
                marginBottom: insets.bottom + space.sm,
              }
            : null,
        ]}
      >
        <SurfaceWash />
        <ScrollView
          alwaysBounceVertical={false}
          style={landscape ? styles.sideScroll : styles.scroll}
          contentContainerStyle={styles.panelContent}
        >
          <View style={styles.recordingStatus}>
            <StatusBadge />
            <RecordingClock />
            {landscape ? <RecordingDistance /> : null}
          </View>
          {landscape ? <LandscapeMetrics /> : <PortraitMetrics />}
          <RecordControls />
        </ScrollView>
      </View>
    </View>
  )
}

function PortraitMetrics() {
  return (
    <>
      <RoutePanel />
      <LiveBanner />
      <GroupBanner />
      <LivePanel />
    </>
  )
}

function LandscapeMetrics() {
  const window = useWindowDimensions()
  const moving = useRecorder((state) => state.phase === 'moving')
  if (!moving) return null
  return window.height < MIN_DIAL_WINDOW ? <LivePanel /> : <Speedometer />
}

function RecordingDistance() {
  const styles = useStyles()
  const format = useFormat()
  const distance = useRecorder((state) => format.distance(state.live.distanceM))
  return (
    <Text
      accessibilityLabel={`${strings.rides.record.distance}: ${distance}`}
      style={[styles.clock, styles.distance]}
    >
      {distance}
    </Text>
  )
}

function RecordingClock() {
  const styles = useStyles()
  const elapsed = useRecorder((state) => state.live.elapsedS)
  return <Text style={styles.clock}>{formatClock(elapsed)}</Text>
}

function RecordingMap({
  bottomInset,
  style,
}: {
  bottomInset: number
  style: StyleProp<ViewStyle>
}) {
  const status = useRecorder((state) => state.status)
  const track = useRecorder((state) => state.track)
  const lastSample = useRecorder((state) => state.lastSample)
  const plan = useFollow((state) => state.session?.route.points)
  const riders = useGroupRiders()
  const meeting = useMeetingStops()
  const lastKnown = useQuery({
    queryKey: ['last-known-position'],
    queryFn: async () =>
      (await Location.getLastKnownPositionAsync()) ??
      Location.getCurrentPositionAsync({ mayShowUserSettingsDialog: false }),
    enabled: status === 'idle',
  })
  const position = lastSample
    ? { lat: lastSample.lat, lon: lastSample.lon }
    : lastKnown.data
      ? {
          lat: lastKnown.data.coords.latitude,
          lon: lastKnown.data.coords.longitude,
        }
      : null
  return (
    <RideMap
      style={style}
      segments={[{ kind: 'recorded', points: track }]}
      plan={plan}
      riders={riders}
      stops={meeting}
      livePosition={position}
      bottomInset={bottomInset}
      followUser
    />
  )
}

function RecordingWakeLock() {
  const active = useRecorder((state) => state.status !== 'idle')
  const keepScreenOn = useKeepScreenOn()
  return active && keepScreenOn.data ? <KeepScreenOn /> : null
}

function KeepScreenOn() {
  useKeepAwake('recording')
  return null
}

const SIDE_PANEL_WIDTH = 340

const MIN_DIAL_WINDOW = 400

const useStyles = createStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'flex-end',
  },
  landscape: { flexDirection: 'row' },
  fullMap: { ...StyleSheet.absoluteFill },
  map: { flex: 1 },
  top: {
    position: 'absolute',
    top: space.md,
    left: space.lg,
    right: space.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  mapBanner: { position: 'absolute', gap: space.sm },
  recordingStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  clock: {
    ...font.label,
    color: colors.foreground,
    fontVariant: ['tabular-nums'],
  },
  distance: { flex: 1, textAlign: 'right' },
  brandPlate: {
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.card,
  },
  panel: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    marginHorizontal: space.sm,
    marginBottom: space.sm,
    backgroundColor: colors.card,
    overflow: 'hidden',
    boxShadow: elevation(colors),
  },
  scroll: { flexGrow: 0 },
  sideScroll: { flex: 1 },
  panelContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: space.md,
    padding: space.lg,
  },
  floating: { marginHorizontal: space.md },
}))
