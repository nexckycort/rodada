import { router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Text, View } from 'react-native'
import { Card } from '../../components/ui/card'
import { font, radius, space } from '../../components/ui/tokens'
import { formatDuration } from '../../i18n/format'
import { strings } from '../../i18n/strings'
import { RideMap } from '../../map/ride-map'
import { useFormat } from '../../settings/use-format'
import type { RideDetail } from '../../storage/rides'
import { createStyles, useColors } from '../../theme/use-theme'
import { formatRideDate, rideTitle } from '../ride-title'

export function RideHero({ ride }: { ride: RideDetail }) {
  const styles = useStyles()
  const colors = useColors()
  const format = useFormat()
  const stats = ride.analysis.stats
  return (
    <Card style={styles.card}>
      <RideMap
        style={styles.map}
        segments={ride.analysis.segments}
        stops={ride.stops}
        bounds={ride.analysis.bounds}
        onStopPress={(stopId) =>
          router.push({
            pathname: '/ride/[id]/stop/[stopId]',
            params: { id: ride.id, stopId },
          })
        }
      />
      <View style={styles.content}>
        <Text accessibilityRole='header' style={styles.title}>
          {rideTitle(ride)}
        </Text>
        <View style={styles.dateRow}>
          <SymbolView
            name={{
              ios: 'calendar',
              android: 'calendar_today',
              web: 'calendar_today',
            }}
            size={14}
            tintColor={colors.mutedForeground}
          />
          <Text style={styles.date}>{formatRideDate(ride.startedAt)}</Text>
        </View>
        <View style={styles.metrics}>
          <View style={styles.distance}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
              {format.distance(stats.distanceM)}
            </Text>
            <Text style={styles.label}>{strings.rides.summary.distance}</Text>
          </View>
          <View style={styles.duration}>
            <Text style={styles.durationValue}>
              {formatDuration(stats.movingS)}
            </Text>
            <Text style={styles.label}>{strings.rides.summary.movingTime}</Text>
          </View>
          <View style={styles.duration}>
            <Text style={styles.durationValue}>
              {format.speed(stats.avgMovingKmh)}
            </Text>
            <Text style={styles.label}>{strings.rides.summary.avgMoving}</Text>
          </View>
        </View>
      </View>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  card: { padding: 0, gap: 0, borderWidth: 0, backgroundColor: colors.clear },
  map: {
    height: 185,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  content: { paddingTop: space.md, gap: space.sm },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  date: { ...font.label, fontWeight: '400', color: colors.mutedForeground },
  title: { ...font.heading, color: colors.foreground },
  metrics: {
    flexDirection: 'row',
    paddingVertical: space.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    marginTop: space.xs,
  },
  distance: { flex: 1, alignItems: 'center', gap: space.xs },
  duration: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  value: { ...font.heading, color: colors.foreground },
  durationValue: { ...font.heading, color: colors.foreground },
  label: {
    ...font.label,
    fontSize: 11,
    color: colors.mutedForeground,
    textAlign: 'center',
  },
}))
