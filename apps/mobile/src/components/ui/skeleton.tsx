import { useEffect } from 'react'
import { type DimensionValue } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { createStyles } from '../../theme/use-theme'
import { radius } from './tokens'

export function Skeleton({
  width = '100%',
  height,
  rounded = 'md',
}: {
  width?: DimensionValue
  height: number
  rounded?: 'md' | 'lg' | 'full'
}) {
  const styles = useStyles()
  const opacity = useSharedValue(1)
  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.45, { duration: 800 }), -1, true))
  }, [opacity])
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }))
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
      style={[
        styles.block,
        { width, height, borderRadius: radius[rounded] },
        animated,
      ]}
    />
  )
}

const useStyles = createStyles((colors) => ({
  block: { backgroundColor: colors.muted },
}))
