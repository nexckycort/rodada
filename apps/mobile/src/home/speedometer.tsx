import { sunset } from '@rodada/theme'
import {
  Canvas,
  Line,
  LinearGradient,
  Path,
  Skia,
  vec,
} from '@shopify/react-native-skia'
import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import { font, space } from '../components/ui/tokens'
import { formatNumber, speedUnit, speedValue } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { useFormat } from '../settings/use-format'
import { createStyles, useColors } from '../theme/use-theme'

const WIDTH = 260
const HEIGHT = 112
const STEPS = 20
const MAX_KMH = 180

function dialPoint(index: number, inset: number) {
  const angle = (Math.PI * index) / STEPS
  return vec(
    WIDTH / 2 - Math.cos(angle) * (WIDTH / 2 - inset),
    HEIGHT - 16 - Math.sin(angle) * (94 - inset)
  )
}

const dial = Array.from({ length: STEPS + 1 }, (_, index) => ({
  outer: dialPoint(index, 4),
  inner: dialPoint(index, index % 5 === 0 ? 15 : 11),
}))

const sweep = Skia.PathBuilder.Make()
  .addArc(Skia.XYWHRect(23, 14, WIDTH - 46, 164), 180, 180)
  .detach()

export function Speedometer() {
  const styles = useStyles()
  const format = useFormat()
  const lost = useRecorder((state) => state.gpsLost)
  const speed = useRecorder((state) =>
    state.gpsLost ? 0 : Math.round(state.live.currentKmh)
  )
  return (
    <View
      accessible
      accessibilityLabel={`${strings.rides.record.speed}: ${lost ? strings.replay.noSpeed : format.speed(speed)}`}
      style={styles.dial}
    >
      <SpeedArc speed={speed} />
      <View style={styles.readout}>
        <Text
          style={styles.number}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.15}
        >
          {lost
            ? strings.replay.noSpeed
            : formatNumber(speedValue(speed, format.units), locale)}
        </Text>
        <Text style={styles.unit}>{speedUnit(format.units)}</Text>
      </View>
    </View>
  )
}

function SpeedArc({ speed }: { speed: number }) {
  const colors = useColors()
  const progress = useSharedValue(0)
  useEffect(() => {
    progress.set(
      withTiming(Math.min(1, Math.max(0, speed / MAX_KMH)), { duration: 250 })
    )
  }, [progress, speed])
  return (
    <Canvas style={dialStyles.canvas}>
      {dial.map((tick, index) => (
        <Line
          key={index}
          p1={tick.outer}
          p2={tick.inner}
          strokeWidth={index % 5 === 0 ? 2 : 1}
          color={colors.mutedForeground}
          opacity={index % 5 === 0 ? 0.75 : 0.4}
        />
      ))}
      <Path
        path={sweep}
        {...STROKE}
        strokeWidth={4}
        color={colors.border}
        strokeCap='round'
      />
      <Path
        path={sweep}
        {...STROKE}
        strokeWidth={4}
        end={progress}
        strokeCap='round'
      >
        <LinearGradient
          start={vec(0, 0)}
          end={vec(WIDTH, 0)}
          colors={sunset(colors)}
        />
      </Path>
    </Canvas>
  )
}

const dialStyles = StyleSheet.create({
  canvas: { position: 'absolute', width: WIDTH, height: HEIGHT },
})

const useStyles = createStyles((colors) => ({
  dial: {
    minHeight: HEIGHT + 12,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  readout: { alignItems: 'center', paddingTop: space.xl, maxWidth: 170 },
  number: {
    ...font.hero,
    lineHeight: 88,
    color: colors.foreground,
    includeFontPadding: false,
  },
  unit: { ...font.caption, color: colors.primary, textTransform: 'uppercase' },
}))

const STROKE = { style: 'stroke' } as const
