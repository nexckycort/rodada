import { elevation } from '@rodada/theme'
import { useQuery } from '@tanstack/react-query'
import { useKeepAwake } from 'expo-keep-awake'
import * as Location from 'expo-location'
import { useState } from 'react'
import { Alert, Linking, Platform, StyleSheet, Text, View } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { SurfaceWash } from '../components/ui/surface-wash'
import { font, radius, space } from '../components/ui/tokens'
import { Wordmark } from '../components/ui/wordmark'
import { formatClock } from '../i18n/format'
import { strings } from '../i18n/strings'
import { RideMap } from '../map/ride-map'
import { useRecorder } from '../recording/recorder'
import { useKeepScreenOn } from '../settings/keep-awake-queries'
import { createStyles } from '../theme/use-theme'
import { LivePanel } from './live-panel'
import { RecordControls } from './record-controls'
import { StatusBadge } from './status-badge'

export function RecordView() {
  const styles = useStyles()
  const [panelHeight, setPanelHeight] = useState(0)
  const fullBleed = Platform.OS === 'android'
  return (
    <View style={styles.screen}>
      <RecordingWakeLock />
      <RecordingMap bottomInset={fullBleed ? panelHeight + space.sm : 0} />
      <View pointerEvents='box-none' style={styles.top}>
        <View style={styles.brandPlate}>
          <Wordmark />
        </View>
        <NavigateButton />
      </View>
      <View
        onLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
        style={[styles.panel, fullBleed ? styles.floating : null]}
      >
        <SurfaceWash />
        <View style={styles.recordingStatus}>
          <StatusBadge />
          <RecordingClock />
        </View>
        <LivePanel />
        <RecordControls />
      </View>
    </View>
  )
}

function NavigateButton() {
  return (
    <Button
      size='sm'
      variant='secondary'
      accessibilityHint={strings.rides.record.navigateHint}
      onPress={() =>
        void Linking.openURL(
          Platform.OS === 'ios' ? 'maps://' : 'geo:0,0'
        ).catch(() => Alert.alert(strings.rides.record.navigateError))
      }
    >
      <ButtonIcon
        name={{
          ios: 'arrow.triangle.turn.up.right.diamond',
          android: 'directions',
          web: 'directions',
        }}
      />
      <ButtonText>{strings.rides.record.navigate}</ButtonText>
    </Button>
  )
}

function RecordingClock() {
  const styles = useStyles()
  const elapsed = useRecorder((state) => state.live.elapsedS)
  return <Text style={styles.clock}>{formatClock(elapsed)}</Text>
}

function RecordingMap({ bottomInset }: { bottomInset: number }) {
  const styles = useStyles()
  const status = useRecorder((state) => state.status)
  const track = useRecorder((state) => state.track)
  const lastSample = useRecorder((state) => state.lastSample)
  const lastKnown = useQuery({
    queryKey: ['last-known-position'],
    queryFn: () => Location.getLastKnownPositionAsync(),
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
      style={Platform.OS === 'android' ? styles.fullMap : styles.map}
      segments={[{ kind: 'recorded', points: track }]}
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

const useStyles = createStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'flex-end',
  },
  fullMap: { ...StyleSheet.absoluteFill },
  map: { flex: 1 },
  top: {
    position: 'absolute',
    top: space.md,
    left: space.lg,
    right: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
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
  brandPlate: {
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.card,
  },
  panel: {
    gap: space.md,
    padding: space.lg,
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
  floating: { marginHorizontal: space.md },
}))
