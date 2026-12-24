import { randomUUID } from 'expo-crypto'
import { useState } from 'react'
import { Alert, Text } from 'react-native'
import { Card, CardTitle } from '../../components/ui/card'
import { ScrollScreen } from '../../components/ui/screen'
import { SwitchRow } from '../../components/ui/switch-row'
import { FieldRow, TextField } from '../../components/ui/text-field'
import { fieldGrow, font } from '../../components/ui/tokens'
import { parseAmount } from '../../i18n/format'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'
import { careIntervals } from '../care-plan'
import { serviceLabel } from '../labels'
import { customKind, isCustomKind } from '../service-kinds'
import { editable, optionalText } from './field-values'
import { DeleteEntryButton, SaveEntryButton } from './form-actions'
import type { FormTarget } from './form-target'

const MAX_MONTHS = 240

export function PlanForm({ bike, garage, kind }: FormTarget) {
  const styles = useStyles()
  const saved = careIntervals(garage.plans).find((plan) => plan.kind === kind)
  const custom = kind === null || isCustomKind(kind)
  const [name, setName] = useState(saved?.name ?? '')
  const [km, setKm] = useState(() => editable(saved?.everyKm))
  const [months, setMonths] = useState(() => editable(saved?.everyMonths))
  const [enabled, setEnabled] = useState(saved?.enabled ?? true)

  const build = () => {
    const everyKm = positive(parseAmount(km))
    const everyMonths = positive(parseAmount(months))
    if (custom && name.trim() === '') {
      Alert.alert(strings.garage.care.needsName)
      return null
    }
    if (everyKm === null && everyMonths === null) {
      Alert.alert(strings.garage.care.needsInterval)
      return null
    }
    return {
      type: 'plan' as const,
      kind: kind ?? customKind(randomUUID()),
      name: custom ? optionalText(name) : null,
      everyKm,
      everyMonths:
        everyMonths === null
          ? null
          : Math.min(MAX_MONTHS, Math.ceil(everyMonths)),
      enabled,
    }
  }

  return (
    <ScrollScreen edges='bottom'>
      <Card>
        {custom ? (
          <TextField
            label={strings.garage.fields.name}
            value={name}
            onChangeText={setName}
            maxLength={80}
          />
        ) : (
          <CardTitle>{serviceLabel(kind)}</CardTitle>
        )}
        <Text style={styles.hint}>{strings.garage.care.planHint}</Text>
        <FieldRow>
          <TextField
            containerStyle={fieldGrow}
            label={strings.garage.care.everyKm}
            value={km}
            onChangeText={setKm}
            keyboardType='number-pad'
            suffix={strings.garage.km}
          />
          <TextField
            containerStyle={fieldGrow}
            label={strings.garage.care.everyMonths}
            value={months}
            onChangeText={setMonths}
            keyboardType='number-pad'
            suffix={strings.garage.months}
          />
        </FieldRow>
        <SwitchRow
          label={strings.garage.care.enabled}
          value={enabled}
          onChange={setEnabled}
        />
      </Card>
      <SaveEntryButton
        bike={bike}
        entryId={saved?.planId ?? null}
        build={build}
      />
      {custom && saved?.planId ? (
        <DeleteEntryButton entryId={saved.planId} />
      ) : null}
    </ScrollScreen>
  )
}

const positive = (value: number | null) =>
  value === null || value <= 0 ? null : value

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
