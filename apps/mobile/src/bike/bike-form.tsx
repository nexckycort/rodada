import { type Bike, type FuelUnit, fromLiters, toLiters } from '@rodada/core'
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
import {
  defaultCurrency,
  defaultFuelUnit,
  parseAmount,
  parseDecimal,
} from '../i18n/format'
import { region, strings } from '../i18n/strings'
import { CurrencyPicker } from '../stops/currency-picker'
import { useDeleteBike, useSaveBike } from './queries'

const FUEL_UNITS = ['liter', 'gallon'] as const satisfies readonly FuelUnit[]

export function BikeForm({ bike }: { bike: Bike | null }) {
  const save = useSaveBike()
  const remove = useDeleteBike()
  const initialUnit = bike?.fuelUnit ?? defaultFuelUnit(region)
  const [name, setName] = useState(bike?.name ?? '')
  const [brand, setBrand] = useState(bike?.brand ?? '')
  const [model, setModel] = useState(bike?.model ?? '')
  const [cc, setCc] = useState(bike?.cc ? String(bike.cc) : '')
  const [odometer, setOdometer] = useState(bike ? String(bike.odometerKm) : '')
  const [plate, setPlate] = useState(bike?.plate ?? '')
  const [year, setYear] = useState(bike?.year ? String(bike.year) : '')
  const [tank, setTank] = useState(
    bike?.tankLiters ? round(fromLiters(bike.tankLiters, initialUnit)) : ''
  )
  const [fuelUnit, setFuelUnit] = useState<FuelUnit>(initialUnit)
  const [efficiency, setEfficiency] = useState(
    bike?.kmPerLiter ? round(bike.kmPerLiter * toLiters(1, initialUnit)) : ''
  )
  const [price, setPrice] = useState(
    bike?.fuelPricePerLiter
      ? round(bike.fuelPricePerLiter.amount * toLiters(1, initialUnit))
      : ''
  )
  const [currency, setCurrency] = useState(
    bike?.fuelPricePerLiter?.currency ?? defaultCurrency(region)
  )
  const unitLabel = fuelUnit === 'gallon' ? 'gal' : 'L'

  const submit = () => {
    if (name.trim() === '') return Alert.alert(strings.bike.nameRequired)
    const perUnitKm = parseDecimal(efficiency)
    const perUnitPrice = parseAmount(price)
    save.mutate(
      {
        id: bike?.id ?? randomUUID(),
        name: name.trim(),
        brand: brand.trim() || null,
        model: model.trim() || null,
        cc: parseDecimal(cc),
        odometerKm: parseAmount(odometer) ?? 0,
        kmPerLiter:
          perUnitKm === null ? null : perUnitKm / toLiters(1, fuelUnit),
        fuelPricePerLiter:
          perUnitPrice === null
            ? null
            : { amount: perUnitPrice * fromLiters(1, fuelUnit), currency },
        fuelUnit,
        plate: plate.replace(/[^A-Za-z\d]/g, '').toUpperCase() || null,
        year: parseYear(year),
        tankLiters:
          parseDecimal(tank) === null
            ? null
            : toLiters(parseDecimal(tank) ?? 0, fuelUnit),
      },
      {
        onSuccess: () => router.back(),
        onError: () => Alert.alert(strings.bike.saveError),
      }
    )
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
          value={name}
          onChangeText={setName}
        />
        <FieldRow>
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.brand}
            value={brand}
            onChangeText={setBrand}
          />
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.model}
            value={model}
            onChangeText={setModel}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.plate}
            value={plate}
            onChangeText={setPlate}
            autoCapitalize='characters'
            autoCorrect={false}
            maxLength={10}
          />
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.year}
            value={year}
            onChangeText={setYear}
            keyboardType='number-pad'
            maxLength={4}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.cc}
            value={cc}
            onChangeText={setCc}
            keyboardType='number-pad'
          />
          <TextField
            containerStyle={fieldGrow}
            label={strings.bike.odometer}
            value={odometer}
            onChangeText={setOdometer}
            keyboardType='number-pad'
          />
        </FieldRow>
      </Card>
      <Card>
        <CardTitle>{strings.bike.fuelUnit}</CardTitle>
        <Segmented
          options={FUEL_UNITS}
          value={fuelUnit}
          labels={{ liter: strings.bike.liter, gallon: strings.bike.gallon }}
          onChange={setFuelUnit}
        />
        <TextField
          label={strings.bike.tank}
          value={tank}
          onChangeText={setTank}
          keyboardType='decimal-pad'
          suffix={unitLabel}
        />
        <TextField
          label={strings.bike.efficiency}
          value={efficiency}
          onChangeText={setEfficiency}
          keyboardType='decimal-pad'
          suffix={`km/${unitLabel}`}
        />
        <TextField
          label={`${strings.bike.fuelPrice} (${fuelUnit === 'gallon' ? strings.bike.perGallon : strings.bike.perLiter})`}
          value={price}
          onChangeText={setPrice}
          keyboardType='decimal-pad'
          suffix={currency}
        />
        <CurrencyPicker value={currency} onChange={setCurrency} />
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

const round = (value: number) => String(Math.round(value * 100) / 100)

const parseYear = (text: string) => {
  const year = parseDecimal(text)
  return year !== null && Number.isInteger(year) && year >= 1900 && year <= 2100
    ? year
    : null
}
