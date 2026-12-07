import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { Card } from '../../components/ui/card'
import { SurfaceWash } from '../../components/ui/surface-wash'
import { font, radius, space } from '../../components/ui/tokens'
import { formatDuration } from '../../i18n/format'
import { strings } from '../../i18n/strings'
import { RideMap } from '../../map/ride-map'
import { useFormat } from '../../settings/use-format'
import type { RideDetail } from '../../storage/rides'
import { createStyles } from '../../theme/use-theme'
import { formatRideDate, rideTitle } from '../ride-title'

export function RideHero({ ride }: { ride: RideDetail }) {
  const styles = useStyles()
  const format = useFormat()
  const stats = ride.analysis.stats
  return (
    <Card style={styles.card}>
      <SurfaceWash />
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
        <Text style={styles.date}>{formatRideDate(ride.startedAt)}</Text>
        <Text accessibilityRole='header' style={styles.title}>
          {rideTitle(ride)}
        </Text>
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
        </View>
      </View>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  card: { padding: 0, gap: 0 },
  map: {
    height: 245,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  content: { padding: space.lg, gap: space.xs },
  date: { ...font.caption, textTransform: 'uppercase', color: colors.primary },
  title: { ...font.title, color: colors.foreground },
  metrics: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.md,
    paddingTop: space.md,
    marginTop: space.md,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  distance: { flex: 1.3 },
  duration: { flex: 1 },
  value: { ...font.display, color: colors.foreground },
  durationValue: { ...font.value, color: colors.foreground },
  label: { ...font.label, color: colors.mutedForeground },
}))
