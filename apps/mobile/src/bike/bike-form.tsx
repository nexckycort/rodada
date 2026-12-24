import type { Bike, FuelUnit } from '@rodada/core'
import { randomUUID } from 'expo-crypto'
import { router } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ScreenTitle, ScrollScreen } from '../components/ui/screen'
import { Segmented } from '../components/ui/segmented'
import { FieldRow, TextField } from '../components/ui/text-field'
import { fieldGrow } from '../components/ui/tokens'
import { region, strings } from '../i18n/strings'
import { CurrencyPicker } from '../stops/currency-picker'
import {
  type BikeFields,
  bikeFields,
  bikeFromFields,
  emptyBikeFields,
} from './bike-fields'
import { useDeleteBike, useSaveBike } from './queries'

const FUEL_UNITS = ['liter', 'gallon'] as const satisfies readonly FuelUnit[]

export function BikeForm({ bike }: { bike: Bike | null }) {
  const save = useSaveBike()
  const remove = useDeleteBike()
  const [fields, setFields] = useState(() =>
    bike ? bikeFields(bike, region) : emptyBikeFields(region)
  )
  const change = (changed: Partial<BikeFields>) =>
    setFields((current) => ({ ...current, ...changed }))
  const unitLabel = fields.fuelUnit === 'gallon' ? 'gal' : 'L'

  const submit = () => {
    if (fields.name.trim() === '') return Alert.alert(strings.bike.nameRequired)
    save.mutate(bikeFromFields(bike?.id ?? randomUUID(), fields), {
      onSuccess: () => router.back(),
      onError: () => Alert.alert(strings.bike.saveError),
    })
  }
  const confirmDelete = () => {
    if (!bike) return
    Alert.alert(strings.bike.deleteTitle, strings.bike.deleteBody, [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: strings.common.delete,
        style: 'destructive',
        onPress: () =>
          remove.mutate(bike.id, { onSuccess: () => router.back() }),
      },
    ])
  }

  return (
    <ScrollScreen edges='bottom'>
      <ScreenTitle>{bike?.name ?? strings.bike.create}</ScreenTitle>
      <Card>
        <TextField
          label={strings.bike.name}
          placeholder={strings.bike.namePlaceholder}
          value={fields.name}
          onChangeText={(name) => change({ name })}
        />
        <FieldRow>
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.brand}
            value={fields.brand}
            onChangeText={(brand) => change({ brand })}
          />
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.model}
            value={fields.model}
            onChangeText={(model) => change({ model })}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.plate}
            value={fields.plate}
            onChangeText={(plate) => change({ plate })}
            autoCapitalize='characters'
            autoCorrect={false}
            maxLength={10}
          />
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.year}
            value={fields.year}
            onChangeText={(year) => change({ year })}
            keyboardType='number-pad'
            maxLength={4}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.cc}
            value={fields.cc}
            onChangeText={(cc) => change({ cc })}
            keyboardType='number-pad'
          />
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.odometer}
            value={fields.odometer}
            onChangeText={(odometer) => change({ odometer })}
            keyboardType='number-pad'
          />
        </FieldRow>
      </Card>
      <Card>
        <CardTitle>{strings.bike.fuelUnit}</CardTitle>
        <Segmented
          options={FUEL_UNITS}
          value={fields.fuelUnit}
          labels={{ liter: strings.bike.liter, gallon: strings.bike.gallon }}
          onChange={(fuelUnit) => change({ fuelUnit })}
        />
        <TextField
          label={strings.bike.tank}
          value={fields.tank}
          onChangeText={(tank) => change({ tank })}
          keyboardType='decimal-pad'
          suffix={unitLabel}
        />
        <TextField
          label={strings.bike.efficiency}
          value={fields.efficiency}
          onChangeText={(efficiency) => change({ efficiency })}
          keyboardType='decimal-pad'
          suffix={`km/${unitLabel}`}
        />
        <TextField
          label={`${strings.bike.fuelPrice} (${fields.fuelUnit === 'gallon' ? strings.bike.perGallon : strings.bike.perLiter})`}
          value={fields.price}
          onChangeText={(price) => change({ price })}
          keyboardType='decimal-pad'
          suffix={fields.currency}
        />
        <CurrencyPicker
          value={fields.currency}
          onChange={(currency) => change({ currency })}
        />
      </Card>
      <Button size='lg' disabled={save.isPending} onPress={submit}>
        {save.isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.common.save}</ButtonText>
      </Button>
      {bike ? (
        <Button
          variant='ghost'
          disabled={remove.isPending}
          onPress={confirmDelete}
        >
          <ButtonText>{strings.bike.delete}</ButtonText>
        </Button>
      ) : null}
    </ScrollScreen>
  )
}
