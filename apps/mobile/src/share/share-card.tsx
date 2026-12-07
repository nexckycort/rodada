import type { Ref } from 'react'
import {
  type HostInstance,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { StatGrid, StatTile } from '../components/ui/stat-tile'
import { SurfaceWash } from '../components/ui/surface-wash'
import { font, radius, space } from '../components/ui/tokens'
import { formatDuration } from '../i18n/format'
import { strings } from '../i18n/strings'
import { formatRideDate } from '../rides/ride-title'
import { TrackPreview } from '../rides/track-preview'
import { useFormat } from '../settings/use-format'
import type { RideDetail } from '../storage/rides'
import { ThemeScope } from '../theme/theme-scope'
import { createStyles } from '../theme/use-theme'

type ShareCardProps = {
  ride: RideDetail
  title: string
  ref: Ref<HostInstance>
}

export function ShareCard(props: ShareCardProps) {
  return (
    <ThemeScope name='dark'>
      <Poster {...props} />
    </ThemeScope>
  )
}

function Poster({ ride, title, ref }: ShareCardProps) {
  const styles = useStyles()
  const format = useFormat()
  const window = useWindowDimensions()
  const width = Math.min(360, window.width - space.xl * 2)
  const stats = ride.analysis.stats
  const tracks = ride.analysis.segments
    .filter((segment) => segment.kind === 'recorded')
    .map((segment) => segment.points)
  return (
    <View ref={ref} collapsable={false} style={[styles.card, { width }]}>
      <SurfaceWash />
      <View style={styles.header}>
        <Text style={styles.date}>{formatRideDate(ride.startedAt)}</Text>
        <Text numberOfLines={2} style={styles.title}>
          {title}
        </Text>
      </View>
      <View style={styles.track}>
        <TrackPreview
          tracks={tracks}
          size={width - space.lg * 2}
          strokeWidth={5}
        />
      </View>
      <View style={styles.distance}>
        <Text style={styles.label}>{strings.rides.summary.distance}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
          {format.distance(stats.distanceM)}
        </Text>
      </View>
      <StatGrid>
        <StatTile
          label={strings.rides.summary.movingTime}
          value={formatDuration(stats.movingS)}
        />
        <StatTile
          label={strings.rides.summary.maxSpeed}
          value={format.speed(stats.maxKmh)}
        />
        <StatTile
          label={strings.rides.summary.elevationGain}
          value={format.altitude(stats.elevationGainM)}
        />
        <StatTile
          label={strings.rides.summary.stops}
          value={String(stats.stopCount)}
        />
      </StatGrid>
      <Text style={styles.brand}>{strings.rides.share.madeWith}</Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  card: {
    alignSelf: 'center',
    gap: space.lg,
    padding: space.lg,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  header: { gap: space.xs, paddingVertical: space.sm },
  title: { ...font.display, color: colors.foreground },
  date: { ...font.caption, textTransform: 'uppercase', color: colors.primary },
  track: {
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  distance: { gap: space.xs },
  value: {
    ...font.display,
    fontSize: 48,
    lineHeight: 54,
    color: colors.foreground,
  },
  label: {
    ...font.caption,
    textTransform: 'uppercase',
    color: colors.mutedForeground,
  },
  brand: {
    ...font.caption,
    color: colors.primary,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderColor: colors.border,
    textTransform: 'uppercase',
  },
}))
