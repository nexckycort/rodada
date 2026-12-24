import type { PicoYPlacaCity } from '@rodada/core'
import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '../components/ui/icon'
import { RowChevron } from '../components/ui/list-row'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { StatusBadge } from '../garage/status-badge'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { PICO_Y_PLACA_ICON } from './icon'
import { localText, VERDICT_TONES, verdictText } from './text'
import { isOfInterest, useChosenCities, useCityDays } from './use-chosen-cities'

export function PicoYPlacaCard({ plate }: { plate: string | null }) {
  const styles = useStyles()
  const colors = useColors()
  const { push } = useRouter()
  const cities = useChosenCities()
  if (!isOfInterest(cities, plate)) return null
  return (
    <Pressable
      accessibilityRole='button'
      android_ripple={{ color: colors.pressed }}
      onPress={() => push('/pico-y-placa')}
      style={styles.card}
    >
      <View style={styles.header}>
        <Icon name={PICO_Y_PLACA_ICON} size={22} tintColor={colors.primary} />
        <Text style={styles.title}>{strings.picoYPlaca.title}</Text>
        <RowChevron />
      </View>
      {cities.length === 0 ? (
        <Text style={styles.meta}>{strings.picoYPlaca.choose}</Text>
      ) : (
        cities.map((city) => (
          <CitySummary key={city.id} city={city} plate={plate} />
        ))
      )}
    </Pressable>
  )
}

function CitySummary({
  city,
  plate,
}: {
  city: PicoYPlacaCity
  plate: string | null
}) {
  const styles = useStyles()
  const { today, tomorrow } = useCityDays(city, plate)
  const now = verdictText(today.verdict, 'today')
  const next = verdictText(tomorrow.verdict, 'tomorrow')
  return (
    <View style={styles.city}>
      <View style={styles.cityHeader}>
        <Text style={styles.cityName}>{city.name}</Text>
        <StatusBadge
          tone={VERDICT_TONES[today.verdict.type]}
          label={strings.picoYPlaca.badge[today.verdict.type]}
        />
      </View>
      <Text style={styles.today}>{now}</Text>
      {next === now ? null : <Text style={styles.meta}>{next}</Text>}
      {today.notices
        .filter((notice) => notice.kind === 'night')
        .map((notice) => (
          <Text key={notice.text.es} style={styles.meta}>
            {localText(notice.text)}
          </Text>
        ))}
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  card: {
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: MIN_TOUCH - space.lg,
  },
  title: {
    ...font.body,
    fontWeight: '700',
    color: colors.foreground,
    flex: 1,
  },
  city: {
    gap: space.xs,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  cityHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  cityName: { ...font.body, fontWeight: '700', color: colors.foreground },
  today: { ...font.body, color: colors.foreground },
  meta: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
