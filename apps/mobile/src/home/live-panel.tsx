import { Text, View } from 'react-native'
import { font, space } from '../components/ui/tokens'
import { formatClock } from '../i18n/format'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { useFormat } from '../settings/use-format'
import { createStyles } from '../theme/use-theme'
import { Speedometer } from './speedometer'

const METRICS = ['distance', 'movingTime', 'avgSpeed'] as const

export function LivePanel() {
  const styles = useStyles()
  return (
    <View style={styles.panel}>
      <Speedometer />
      <View style={styles.row}>
        {METRICS.map((metric) => (
          <Metric key={metric} metric={metric} />
        ))}
      </View>
    </View>
  )
}

function Metric({ metric }: { metric: (typeof METRICS)[number] }) {
  const styles = useStyles()
  const format = useFormat()
  const value = useRecorder((state) => {
    if (metric === 'distance') return format.distance(state.live.distanceM)
    if (metric === 'movingTime') return formatClock(state.live.movingS)
    return format.speed(state.live.avgMovingKmh)
  })
  const label = strings.rides.record[metric]
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={styles.metric}
    >
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
        {value}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  panel: { gap: space.sm },
  row: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: space.md,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.xs,
  },
  value: { ...font.value, color: colors.foreground },
  label: { ...font.label, color: colors.mutedForeground, textAlign: 'center' },
}))
