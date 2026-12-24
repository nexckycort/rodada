import type { StyleProp, ViewStyle } from 'react-native'
import { TextField } from '../../components/ui/text-field'
import { strings } from '../../i18n/strings'
import { optionalLabel } from './field-values'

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
