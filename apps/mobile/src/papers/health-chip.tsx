import { SymbolView } from 'expo-symbols'
import { Text, View } from 'react-native'
import { font, space } from '../components/ui/tokens'
import { vehicleHealth } from '../home/vehicle-health'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { useBikeDocuments, useBikeFinesSummary } from './queries'
import { useToday } from './use-today'

export function HealthChip({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const colors = useColors()
  const today = useToday()
  const documents = useBikeDocuments(bikeId)
  const fines = useBikeFinesSummary(bikeId)
  if (documents.isPending || documents.isError) return null
  const health = vehicleHealth(documents.data, fines.data ?? null, today)
  const tint =
    health === 'ok'
      ? colors.success
      : health === 'expired'
        ? colors.destructive
        : colors.warning
  const label =
    health === 'ok'
      ? strings.home.healthOk
      : health === 'warning'
        ? strings.home.healthWarning
        : strings.home.healthExpired
  return (
    <View style={[styles.chip, { borderColor: tint }]}>
      <SymbolView
        name={{
          ios: health === 'ok' ? 'checkmark.circle' : 'exclamationmark.circle',
          android: health === 'ok' ? 'check_circle' : 'error_outline',
          web: health === 'ok' ? 'check_circle' : 'error_outline',
        }}
        size={14}
        tintColor={tint}
      />
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  label: { ...font.label, fontSize: 12 },
}))
