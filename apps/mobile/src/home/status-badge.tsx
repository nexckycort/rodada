import { RIDE_TUNING, type RecorderPhase } from '@rodada/core'
import type { SymbolViewProps } from 'expo-symbols'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { Icon } from '../components/ui/icon'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { type RecorderStatus, useRecorder } from '../recording/recorder'
import { createStyles, useColors } from '../theme/use-theme'

type BadgeKind = keyof typeof strings.rides.record.status

export function StatusBadge() {
  const styles = useStyles()
  const colors = useColors()
  const status = useRecorder((state) => state.status)
  const phase = useRecorder((state) => state.phase)
  const gpsLost = useRecorder((state) => state.gpsLost)
  const weak = useRecorder(
    (state) => (state.lastSample?.accuracy ?? 0) > RIDE_TUNING.maxAccuracyM
  )
  const kind = badgeKind({ status, phase, gpsLost, weak })
  const tone = {
    idle: colors.mutedForeground,
    moving: colors.success,
    autoPaused: colors.warning,
    paused: colors.warning,
    noGps: colors.destructive,
    weakGps: colors.warning,
    finishing: colors.mutedForeground,
  }[kind]
  const pulse = useSharedValue(1)
  useEffect(() => {
    if (kind === 'moving')
      pulse.set(withRepeat(withTiming(0.45, { duration: 720 }), -1, true))
    return () => {
      cancelAnimation(pulse)
      pulse.set(1)
    }
  }, [kind, pulse])
  const animated = useAnimatedStyle(() => ({ opacity: pulse.get() }))
  return (
    <View
      accessibilityRole='text'
      accessibilityLiveRegion='polite'
      style={styles.badge}
    >
      <Animated.View style={animated}>
        <Icon name={ICONS[kind]} size={16} tintColor={tone} />
      </Animated.View>
      <Text style={styles.label}>{strings.rides.record.status[kind]}</Text>
    </View>
  )
}

const badgeKind = (state: {
  readonly status: RecorderStatus
  readonly phase: RecorderPhase
  readonly gpsLost: boolean
  readonly weak: boolean
}): BadgeKind => {
  if (state.status !== 'recording') return state.status
  if (state.gpsLost) return 'noGps'
  return state.phase === 'moving' && state.weak ? 'weakGps' : state.phase
}

const ICONS: Record<BadgeKind, SymbolViewProps['name']> = {
  idle: { ios: 'location.circle', android: 'location_on', web: 'location_on' },
  moving: {
    ios: 'record.circle.fill',
    android: 'radio_button_checked',
    web: 'radio_button_checked',
  },
  autoPaused: {
    ios: 'pause.circle.fill',
    android: 'pause_circle',
    web: 'pause_circle',
  },
  paused: {
    ios: 'pause.circle.fill',
    android: 'pause_circle',
    web: 'pause_circle',
  },
  weakGps: {
    ios: 'location.circle',
    android: 'gps_not_fixed',
    web: 'gps_not_fixed',
  },
  noGps: { ios: 'location.slash.fill', android: 'gps_off', web: 'gps_off' },
  finishing: {
    ios: 'hourglass',
    android: 'hourglass_empty',
    web: 'hourglass_empty',
  },
}

const useStyles = createStyles((colors) => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    boxShadow: `0 2px 10px ${colors.shadow}`,
  },
  label: { ...font.label, color: colors.foreground },
}))
