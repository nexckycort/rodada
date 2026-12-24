import { SymbolView } from 'expo-symbols'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { StatusBadge } from '../garage/status-badge'
import { strings } from '../i18n/strings'
import { useToday } from '../papers/use-today'
import { setPicoYPlaca, usePreferences } from '../settings/preferences'
import { createStyles, useColors } from '../theme/use-theme'
import {
  type PicoYPlacaCity,
  PICO_Y_PLACA_CITIES,
  picoYPlacaStatus,
  plateDigit,
} from './pico-y-placa'

export function PicoYPlacaCard({
  bikeId,
  plate,
}: {
  bikeId: string
  plate: string | null
}) {
  const styles = useStyles()
  const colors = useColors()
  const today = useToday()
  const stored = usePreferences((state) => state.picoYPlaca[bikeId])
  const [editing, setEditing] = useState(false)
  const allowed =
    stored !== undefined &&
    picoYPlacaStatus(stored.city, stored.digit, today) === 'allowed'
  return (
    <View style={styles.picoCard}>
      <Pressable
        accessibilityRole='button'
        accessibilityState={{ expanded: editing }}
        android_ripple={{ color: colors.pressed }}
        onPress={() => setEditing((open) => !open)}
        style={styles.picoRow}
      >
        <View style={styles.iconTile}>
          <SymbolView
            name={{
              ios: 'car',
              android: 'directions_car',
              web: 'directions_car',
            }}
            size={24}
            tintColor={colors.foreground}
          />
        </View>
        <View style={styles.summaryBody}>
          <Text style={styles.summaryTitle}>
            {strings.vehicle.picoYPlaca.title}
          </Text>
          <Text style={styles.summaryMeta}>
            {stored !== undefined
              ? strings.vehicle.picoYPlaca.cities[stored.city]
              : strings.vehicle.picoYPlaca.setUp}
          </Text>
        </View>
        {stored !== undefined ? (
          <StatusBadge
            tone={allowed ? 'ok' : 'expired'}
            label={
              allowed
                ? strings.vehicle.picoYPlaca.canGoOut
                : strings.vehicle.picoYPlaca.cannotGoOut
            }
          />
        ) : (
          <SymbolView
            name={{
              ios: 'chevron.right',
              android: 'chevron_right',
              web: 'chevron_right',
            }}
            size={18}
            tintColor={colors.mutedForeground}
          />
        )}
      </Pressable>
      {editing ? (
        <View style={styles.picoForm}>
          {stored !== undefined ? (
            <>
              <Text style={styles.hint}>
                {strings.vehicle.picoYPlaca.source}
              </Text>
              <Button
                variant='outline'
                onPress={() => void setPicoYPlaca(bikeId, null)}
              >
                <ButtonText>{strings.vehicle.picoYPlaca.clear}</ButtonText>
              </Button>
            </>
          ) : (
            <PicoYPlacaForm
              bikeId={bikeId}
              plate={plate}
              onSaved={() => setEditing(false)}
            />
          )}
        </View>
      ) : null}
    </View>
  )
}

function PicoYPlacaForm({
  bikeId,
  plate,
  onSaved,
}: {
  bikeId: string
  plate: string | null
  onSaved: () => void
}) {
  const styles = useStyles()
  const digit = plateDigit(plate)
  const [city, setCity] = useState<PicoYPlacaCity | null>(null)
  const [manualDigit, setManualDigit] = useState<number | null>(null)
  const chosenDigit = manualDigit ?? digit
  return (
    <View style={styles.formGap}>
      <Text style={styles.hint}>{strings.vehicle.picoYPlaca.noConfig}</Text>
      <Text style={styles.label}>{strings.vehicle.picoYPlaca.city}</Text>
      <View style={styles.cityWrap}>
        {PICO_Y_PLACA_CITIES.map((candidate) => (
          <Pressable
            key={candidate}
            accessibilityRole='radio'
            accessibilityState={{ checked: city === candidate }}
            onPress={() => setCity(candidate)}
            style={[
              styles.cityChip,
              city === candidate ? styles.citySelected : null,
            ]}
          >
            <Text
              style={
                city === candidate ? styles.cityLabelSelected : styles.cityLabel
              }
            >
              {strings.vehicle.picoYPlaca.cities[candidate]}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>{strings.vehicle.picoYPlaca.digit}</Text>
      <View style={styles.cityWrap}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((candidate) => (
          <Pressable
            key={candidate}
            accessibilityRole='radio'
            accessibilityState={{ checked: chosenDigit === candidate }}
            onPress={() => setManualDigit(candidate)}
            style={[
              styles.cityChip,
              chosenDigit === candidate ? styles.citySelected : null,
            ]}
          >
            <Text
              style={
                chosenDigit === candidate
                  ? styles.cityLabelSelected
                  : styles.cityLabel
              }
            >
              {candidate}
            </Text>
          </Pressable>
        ))}
      </View>
      {city !== null && chosenDigit !== null ? (
        <Button
          onPress={() =>
            void setPicoYPlaca(bikeId, { city, digit: chosenDigit }).then(
              onSaved
            )
          }
        >
          <ButtonText>{strings.vehicle.picoYPlaca.save}</ButtonText>
        </Button>
      ) : null}
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  summaryBody: { flex: 1, gap: 2 },
  summaryTitle: { ...font.body, fontWeight: '700', color: colors.foreground },
  summaryMeta: {
    ...font.label,
    fontWeight: '400',
    fontSize: 11,
    color: colors.mutedForeground,
  },
  picoCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  picoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 68,
    padding: space.md,
  },
  picoForm: {
    gap: space.md,
    paddingHorizontal: space.md,
    paddingBottom: space.md,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { ...font.label, color: colors.mutedForeground },
  formGap: { gap: space.md },
  label: { ...font.label, color: colors.mutedForeground },
  cityWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cityChip: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
  },
  citySelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  cityLabel: { ...font.label, color: colors.foreground },
  cityLabelSelected: { color: colors.primaryForeground },
}))
