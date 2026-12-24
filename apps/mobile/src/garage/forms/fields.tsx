import type { Bike, Money } from '@rodada/core'
import type { StyleProp, ViewStyle } from 'react-native'
import { TextField } from '../../components/ui/text-field'
import { defaultCurrency, parseAmount } from '../../i18n/format'
import { region, strings } from '../../i18n/strings'

export const bikeCurrency = (bike: Bike) =>
  bike.fuelPricePerLiter?.currency ?? defaultCurrency(region)

export const optionalText = (text: string) => text.trim() || null

export const optionalLabel = (label: string) =>
  `${label} (${strings.garage.optional})`

export const moneyFrom = (text: string, currency: string): Money | null => {
  const amount = parseAmount(text)
  return amount === null || amount < 0 ? null : { amount, currency }
}

export const odometerFrom = (text: string) => {
  const odometer = parseAmount(text)
  return odometer === null || odometer < 0 ? null : odometer
}

export const editable = (value: number | null | undefined) =>
  value === null || value === undefined
    ? ''
    : String(Math.round(value * 100) / 100)

export const initialOdometer = (
  bike: Bike,
  saved: { readonly odometerKm: number | null } | undefined
) =>
  saved === undefined
    ? editable(bike.odometerKm > 0 ? Math.round(bike.odometerKm) : null)
    : editable(saved.odometerKm)

type FieldProps = {
  readonly value: string
  readonly onChange: (text: string) => void
  readonly containerStyle?: StyleProp<ViewStyle>
}

export function OdometerField({ value, onChange, containerStyle }: FieldProps) {
  return (
    <TextField
      containerStyle={containerStyle}
      label={strings.garage.fields.odometer}
      value={value}
      onChangeText={onChange}
      keyboardType='number-pad'
      suffix={strings.garage.km}
    />
  )
}

export function MoneyField({
  label,
  currency,
  value,
  onChange,
  containerStyle,
}: FieldProps & { readonly label: string; readonly currency: string }) {
  return (
    <TextField
      containerStyle={containerStyle}
      label={label}
      value={value}
      onChangeText={onChange}
      keyboardType='decimal-pad'
      suffix={currency}
    />
  )
}

export function NoteField({ value, onChange }: FieldProps) {
  return (
    <TextField
      label={optionalLabel(strings.garage.fields.note)}
      value={value}
      onChangeText={onChange}
      multiline
      maxLength={1000}
    />
  )
}
