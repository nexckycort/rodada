import { fromLiters, toLiters } from '@rodada/core'
import { useState } from 'react'
import { Alert } from 'react-native'
import { Card } from '../../components/ui/card'
import { DateField } from '../../components/ui/date-field'
import { ScrollScreen } from '../../components/ui/screen'
import { SwitchRow } from '../../components/ui/switch-row'
import { FieldRow, TextField } from '../../components/ui/text-field'
import { fieldGrow } from '../../components/ui/tokens'
import { parseDecimal } from '../../i18n/format'
import { strings } from '../../i18n/strings'
import { useToday } from '../../papers/use-today'
import {
  bikeCurrency,
  editable,
  initialOdometer,
  moneyFrom,
  odometerFrom,
  optionalLabel,
  optionalText,
} from './field-values'
import { MoneyField, OdometerField } from './fields'
import { DeleteEntryButton, SaveEntryButton } from './form-actions'
import type { FormTarget } from './form-target'

export function FuelForm({ bike, garage, entryId }: FormTarget) {
  const today = useToday()
  const saved = garage.fuel.find((entry) => entry.id === entryId)?.data
  const pricePerUnit =
    (bike.fuelPricePerLiter?.amount ?? 0) * toLiters(1, bike.fuelUnit)
  const [date, setDate] = useState(() =>
    saved ? new Date(saved.filledAt) : new Date()
  )
  const [odometer, setOdometer] = useState(() => initialOdometer(bike, saved))
  const [amount, setAmount] = useState(() =>
    editable(saved ? fromLiters(saved.liters, bike.fuelUnit) : null)
  )
  const [total, setTotal] = useState(() => editable(saved?.total?.amount))
  const [station, setStation] = useState(saved?.station ?? '')
  const [fullTank, setFullTank] = useState(saved?.fullTank ?? true)
  const [missed, setMissed] = useState(saved?.missedPrevious ?? false)
  const currency = saved?.total?.currency ?? bikeCurrency(bike)

  const changeTotal = (text: string) => {
    setTotal(text)
    const paid = moneyFrom(text, currency)
    if (paid === null || pricePerUnit <= 0 || saved !== undefined) return
    setAmount(editable(paid.amount / pricePerUnit))
  }

  const build = () => {
    const volume = parseDecimal(amount)
    if (volume === null || volume <= 0) {
      Alert.alert(strings.garage.fuel.needsAmount)
      return null
    }
    return {
      type: 'fuel' as const,
      filledAt: date.getTime(),
      odometerKm: odometerFrom(odometer),
      liters: toLiters(volume, bike.fuelUnit),
      total: moneyFrom(total, currency),
      fullTank,
      missedPrevious: missed,
      station: optionalText(station),
    }
  }

  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <FieldRow>
          <MoneyField
            containerStyle={fieldGrow}
            label={strings.garage.fuel.total}
            currency={currency}
            value={total}
            onChange={changeTotal}
          />
          <TextField
            containerStyle={fieldGrow}
            label={strings.garage.fuel.amount}
            value={amount}
            onChangeText={setAmount}
            keyboardType='decimal-pad'
            suffix={bike.fuelUnit === 'gallon' ? 'gal' : 'L'}
          />
        </FieldRow>
        <OdometerField value={odometer} onChange={setOdometer} />
        <SwitchRow
          label={strings.garage.fuel.fullTank}
          value={fullTank}
          onChange={setFullTank}
        />
      </Card>
      <Card>
        <DateField
          label={strings.garage.fields.date}
          value={date}
          onChange={setDate}
          maximumDate={today}
        />
        <TextField
          label={optionalLabel(strings.garage.fuel.station)}
          value={station}
          onChangeText={setStation}
          maxLength={120}
        />
        <SwitchRow
          label={strings.garage.fuel.missedPrevious}
          value={missed}
          onChange={setMissed}
        />
      </Card>
      <SaveEntryButton bike={bike} entryId={entryId} build={build} />
      {entryId === null ? null : <DeleteEntryButton entryId={entryId} />}
    </ScrollScreen>
  )
}
