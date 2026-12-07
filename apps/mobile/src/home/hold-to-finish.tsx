import * as Haptics from 'expo-haptics'
import { SymbolView } from 'expo-symbols'
import { Text, View } from 'react-native'
import {
  GestureDetector,
  useLongPressGesture,
} from 'react-native-gesture-handler'
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'

const HOLD_MS = 1200

export function HoldToFinish({ onFinish }: { onFinish: () => void }) {
  const styles = useStyles()
  const colors = useColors()
  const progress = useSharedValue(0)
  const fill = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.get() }],
  }))
  const confirm = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    onFinish()
  }
  const hold = useLongPressGesture({
    minDuration: HOLD_MS,
    onBegin: () => {
      'worklet'
      progress.set(
        withTiming(1, { duration: HOLD_MS, reduceMotion: ReduceMotion.Never })
      )
    },
    onActivate: () => {
      'worklet'
      scheduleOnRN(confirm)
    },
    onFinalize: () => {
      'worklet'
      cancelAnimation(progress)
      progress.set(withTiming(0, { duration: 150 }))
    },
  })
  return (
    <GestureDetector gesture={hold}>
      <View
        accessible
        accessibilityRole='button'
        accessibilityLabel={strings.rides.record.finish}
        accessibilityHint={strings.rides.record.holdToFinish}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={onFinish}
        style={styles.button}
      >
        <Animated.View style={[styles.fill, fill]} />
        <View style={styles.content}>
          <SymbolView
            name={{ ios: 'stop.fill', android: 'stop', web: 'stop' }}
            size={20}
            tintColor={colors.destructive}
          />
          <Text style={styles.label}>{strings.rides.record.finish}</Text>
        </View>
        <Text style={styles.hint}>{strings.rides.record.holdToFinish}</Text>
      </View>
    </GestureDetector>
  )
}

const useStyles = createStyles((colors) => ({
  button: {
    flex: 1,
    minHeight: 68,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.card,
    borderColor: colors.destructive,
    borderWidth: 1,
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    transformOrigin: 'left',
    backgroundColor: colors.primarySubtle,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: {
    ...font.button,
    fontSize: 17,
    fontWeight: '800',
    color: colors.destructive,
  },
  hint: {
    ...font.label,
    fontSize: 11,
    color: colors.mutedForeground,
    textAlign: 'center',
  },
}))
