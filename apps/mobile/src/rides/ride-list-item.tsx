import { router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { memo } from 'react'
import { Pressable, Text, View } from 'react-native'
import { font, radius, space } from '../components/ui/tokens'
import { formatDuration } from '../i18n/format'
import { strings } from '../i18n/strings'
import { useFormat } from '../settings/use-format'
import type { RideSummary } from '../storage/rides'
import { createStyles, useColors } from '../theme/use-theme'
import { formatRideDate, rideTitle } from './ride-title'
import { TrackPreview } from './track-preview'

export const RideListItem = memo(function RideListItem({
  ride,
}: {
  ride: RideSummary
}) {
  const styles = useStyles()
  const colors = useColors()
  const format = useFormat()
  const title = rideTitle(ride)
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={title}
      android_ripple={{ color: colors.pressed }}
      onPress={() =>
        router.push({ pathname: '/ride/[id]', params: { id: ride.id } })
      }
      style={styles.item}
    >
      <View style={styles.preview}>
        <TrackPreview tracks={[ride.previewTrack]} size={PREVIEW_SIZE} />
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        <Text style={styles.date}>{formatRideDate(ride.startedAt)}</Text>
        {ride.stats ? (
          <Text numberOfLines={1} style={styles.stats}>
            {`${format.distance(ride.stats.distanceM)} · ${formatDuration(ride.stats.movingS)} · ${format.speed(ride.stats.avgMovingKmh)}`}
          </Text>
        ) : (
          <Text style={styles.stats}>{strings.rides.history.inProgress}</Text>
        )}
      </View>
      <SymbolView
        name={{
          ios: 'chevron.right',
          android: 'chevron_right',
          web: 'chevron_right',
        }}
        tintColor={colors.mutedForeground}
        size={16}
      />
    </Pressable>
  )
})

const PREVIEW_SIZE = 84

const useStyles = createStyles((colors) => ({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    overflow: 'hidden',
  },
  preview: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.muted,
  },
  body: { flex: 1, gap: 2 },
  title: { ...font.heading, color: colors.foreground },
  date: { ...font.label, fontWeight: '400', color: colors.mutedForeground },
  stats: { ...font.label, color: colors.foreground },
}))
