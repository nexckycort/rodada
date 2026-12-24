import { Pressable, Text, View } from 'react-native'
import { Icon } from '../components/ui/icon'
import { Section, SectionHeader } from '../components/ui/section'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { usePicoYPlacaRules } from './rules-store'
import { toggleCity, usePicoYPlacaSettings } from './settings'

export function CityPicker() {
  const styles = useStyles()
  const cities = usePicoYPlacaRules((state) => state.rules.cities)
  const chosen = new Set(usePicoYPlacaSettings((state) => state.cities))
  return (
    <Section>
      <SectionHeader title={strings.picoYPlaca.cities} />
      <View style={styles.group}>
        {cities.map((city) => (
          <CityChip
            key={city.id}
            id={city.id}
            name={city.name}
            checked={chosen.has(city.id)}
          />
        ))}
      </View>
      <Text style={styles.hint}>{strings.picoYPlaca.citiesHint}</Text>
    </Section>
  )
}

function CityChip({
  id,
  name,
  checked,
}: {
  id: string
  name: string
  checked: boolean
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole='checkbox'
      accessibilityState={{ checked }}
      android_ripple={{ color: colors.pressed }}
      onPress={() => void toggleCity(id)}
      style={[styles.chip, checked ? styles.checked : null]}
    >
      {checked ? (
        <Icon
          name={{ ios: 'checkmark', android: 'check', web: 'check' }}
          size={16}
          tintColor={colors.primary}
        />
      ) : null}
      <Text style={checked ? styles.checkedLabel : styles.label}>{name}</Text>
    </Pressable>
  )
}

const useStyles = createStyles((colors) => ({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: MIN_TOUCH,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  checked: {
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primary,
  },
  label: {
    ...font.label,
    fontSize: 15,
    lineHeight: 22,
    color: colors.foreground,
  },
  checkedLabel: {
    ...font.label,
    fontSize: 15,
    lineHeight: 22,
    color: colors.primary,
  },
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
