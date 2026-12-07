import type { Stop } from '@rodada/core'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Pressable, Text, View } from 'react-native'
import { Button, ButtonText } from '../../components/ui/button'
import { font, radius, space } from '../../components/ui/tokens'
import { formatDuration } from '../../i18n/format'
import { locale, strings } from '../../i18n/strings'
import { useFormat } from '../../settings/use-format'
import { stopIcon, stopLabel } from '../../stops/stop-kind'
import { createStyles, useColors } from '../../theme/use-theme'

const timeFormat = new Intl.DateTimeFormat(locale, {
  hour: 'numeric',
  minute: '2-digit',
})

export function StopCard({
  rideId,
  stop,
  onStartHere,
  onEndHere,
}: {
  rideId: string
  stop: Stop
  onStartHere: () => void
  onEndHere: () => void
}) {
  const styles = useStyles()
  const colors = useColors()
  const format = useFormat()
  const photo = stop.photos[0]
  const spent = stop.expense ?? stop.fuel?.total ?? null
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={`${stopLabel(stop.kind)}, ${stop.placeName ?? ''}`}
        android_ripple={{ color: colors.pressed }}
        onPress={() =>
          router.push({
            pathname: '/ride/[id]/stop/[stopId]',
            params: { id: rideId, stopId: stop.id },
          })
        }
        style={styles.main}
      >
        <View style={styles.icon}>
          <SymbolView
            name={stopIcon(stop.kind)}
            size={22}
            tintColor={colors.stopForeground}
          />
        </View>
        <View style={styles.body}>
          <Text numberOfLines={1} style={styles.title}>
            {stop.placeName ?? stopLabel(stop.kind)}
          </Text>
          <Text style={styles.meta}>
            {`${stopLabel(stop.kind)} · ${timeFormat.format(stop.startedAt)} · ${formatDuration(stop.durationS)}`}
          </Text>
          {spent ? (
            <Text style={styles.money}>{format.money(spent)}</Text>
          ) : null}
          {stop.note ? (
            <Text numberOfLines={2} style={styles.meta}>
              {stop.note}
            </Text>
          ) : null}
        </View>
        {photo ? (
          <Image
            source={photo.uri}
            style={styles.photo}
            contentFit='cover'
            transition={150}
          />
        ) : (
          <SymbolView
            name={{
              ios: 'chevron.right',
              android: 'chevron_right',
              web: 'chevron_right',
            }}
            size={16}
            tintColor={colors.mutedForeground}
          />
        )}
      </Pressable>
      <View style={styles.actions}>
        <Button size='sm' variant='ghost' onPress={onStartHere}>
          <ButtonText>{strings.rides.summary.startHere}</ButtonText>
        </Button>
        <Button size='sm' variant='ghost' onPress={onEndHere}>
          <ButtonText>{strings.rides.summary.endHere}</ButtonText>
        </Button>
      </View>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  card: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
  },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.stop,
  },
  body: { flex: 1, gap: 2 },
  title: { ...font.heading, color: colors.foreground },
  meta: { ...font.label, fontWeight: '400', color: colors.mutedForeground },
  money: { ...font.label, color: colors.foreground },
  photo: { width: 64, height: 64, borderRadius: radius.sm },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: space.xs,
    paddingBottom: space.xs,
  },
}))
