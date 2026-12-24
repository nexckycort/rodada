import {
  fromLiters,
  type FuelUnit,
  type Stop,
  STOP_KINDS,
  type StopKind,
  toLiters,
} from '@rodada/core'
import { router, usePreventRemove } from 'expo-router'
import { useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { Chip, ChipGroup } from '../components/ui/chip'
import { ScrollScreen } from '../components/ui/screen'
import { Segmented } from '../components/ui/segmented'
import { SurfaceWash } from '../components/ui/surface-wash'
import { SymbolTile } from '../components/ui/symbol-tile'
import { FieldRow, TextField } from '../components/ui/text-field'
import { fieldGrow, font, space } from '../components/ui/tokens'
import {
  defaultCurrency,
  formatDuration,
  parseAmount,
  parseDecimal,
} from '../i18n/format'
import { region, strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { CurrencyPicker } from './currency-picker'
import { PhotoStrip } from './photo-strip'
import { PlaceField } from './place-field'
import { useUpdateStop } from './queries'
import { stopIcon, stopLabel } from './stop-kind'

const FUEL_UNITS = ['liter', 'gallon'] as const satisfies readonly FuelUnit[]

export function StopForm({
  initialStop,
  initialFuelUnit,
}: {
  initialStop: Stop
  initialFuelUnit: FuelUnit
}) {
  const stop = initialStop
  const styles = useStyles()
  const update = useUpdateStop(stop.id)
  const [kind, setKind] = useState<StopKind | null>(stop.kind)
  const [placeName, setPlaceName] = useState(stop.placeName ?? '')
  const [note, setNote] = useState(stop.note ?? '')
  const initialCurrency =
    stop.expense?.currency ??
    stop.fuel?.total?.currency ??
    defaultCurrency(region)
  const initialAmount = numberText(
    stop.expense?.amount ?? stop.fuel?.total?.amount
  )
  const initialVolume = numberText(
    stop.fuel ? fromLiters(stop.fuel.liters, initialFuelUnit) : undefined
  )
  const [currency, setCurrency] = useState(initialCurrency)
  const [amount, setAmount] = useState(initialAmount)
  const [fuelUnit, setFuelUnit] = useState<FuelUnit>(initialFuelUnit)
  const [volume, setVolume] = useState(initialVolume)
  const [leaving, setLeaving] = useState(false)
  const draft = [kind, placeName, note, currency, amount, fuelUnit, volume]
  const initial = [
    stop.kind,
    stop.placeName ?? '',
    stop.note ?? '',
    initialCurrency,
    initialAmount,
    initialFuelUnit,
    initialVolume,
  ]
  const dirty = draft.some((value, index) => value !== initial[index])
  const disablePrevention = usePreventRemove(
    dirty && !leaving,
    ({ repeat }) => {
      Alert.alert(strings.stops.discardTitle, strings.stops.discardBody, [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: strings.stops.discardChanges,
          style: 'destructive',
          onPress: () => {
            setLeaving(true)
            repeat()
          },
        },
      ])
    }
  )

  const save = () => {
    const money = parseAmount(amount)
    const expense = money === null ? null : { amount: money, currency }
    const fuelVolume = parseDecimal(volume)
    update.mutate(
      {
        kind,
        placeName: placeName.trim() || null,
        note: note.trim() || null,
        expense: kind === 'fuel' ? null : expense,
        fuel:
          kind === 'fuel' && fuelVolume !== null
            ? { liters: toLiters(fuelVolume, fuelUnit), total: expense }
            : null,
      },
      {
        onSuccess: () => {
          setLeaving(true)
          disablePrevention()
          router.back()
        },
        onError: () => Alert.alert(strings.stops.saveError),
      }
    )
  }

  return (
    <ScrollScreen edges='bottom'>
      <Card style={styles.hero}>
        <SurfaceWash />
        <SymbolTile name={stopIcon(kind)} />
        <View style={styles.identity}>
          <CardTitle>{stopLabel(kind)}</CardTitle>
          <Text
            style={styles.meta}
          >{`${strings.stops.duration} · ${formatDuration(stop.durationS)}`}</Text>
        </View>
      </Card>
      <Card>
        <CardTitle>{strings.stops.kind}</CardTitle>
        <ChipGroup>
          {STOP_KINDS.map((option) => (
            <Chip
              key={option}
              label={strings.stops.kinds[option]}
              icon={stopIcon(option)}
              selected={kind === option}
              onPress={() => setKind(kind === option ? null : option)}
            />
          ))}
        </ChipGroup>
      </Card>
      <Card>
        <PlaceField stop={stop} value={placeName} onChange={setPlaceName} />
      </Card>
      <Card>
        <CardTitle>{strings.stops.photos}</CardTitle>
        <PhotoStrip stop={stop} />
      </Card>
      <Card>
        <CardTitle>
          {kind === 'fuel' ? strings.stops.fuel.title : strings.stops.expense}
        </CardTitle>
        {kind === 'fuel' ? (
          <FuelFields
            unit={fuelUnit}
            volume={volume}
            onUnitChange={setFuelUnit}
            onVolumeChange={setVolume}
          />
        ) : null}
        <FieldRow>
          <TextField
            containerStyle={fieldGrow}
            label={
              kind === 'fuel' ? strings.stops.fuel.total : strings.stops.amount
            }
            value={amount}
            onChangeText={setAmount}
            keyboardType='decimal-pad'
            suffix={currency}
          />
        </FieldRow>
        <CurrencyPicker value={currency} onChange={setCurrency} />
      </Card>
      <Card>
        <TextField
          label={strings.stops.note}
          placeholder={strings.stops.notePlaceholder}
          value={note}
          onChangeText={setNote}
          multiline
        />
      </Card>
      <Button size='lg' disabled={update.isPending} onPress={save}>
        {update.isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.common.save}</ButtonText>
      </Button>
    </ScrollScreen>
  )
}

function FuelFields({
  unit,
  volume,
  onUnitChange,
  onVolumeChange,
}: {
  unit: FuelUnit
  volume: string
  onUnitChange: (unit: FuelUnit) => void
  onVolumeChange: (volume: string) => void
}) {
  const labels = {
    liter: strings.stops.fuel.liters,
    gallon: strings.stops.fuel.gallons,
  }
  return (
    <>
      <Segmented
        options={FUEL_UNITS}
        value={unit}
        labels={labels}
        onChange={onUnitChange}
      />
      <TextField
        label={labels[unit]}
        value={volume}
        onChangeText={onVolumeChange}
        keyboardType='decimal-pad'
        suffix={unit === 'gallon' ? 'gal' : 'L'}
      />
    </>
  )
}

const numberText = (value: number | undefined) =>
  value === undefined ? '' : String(Math.round(value * 100) / 100)

const useStyles = createStyles((colors) => ({
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  identity: { flex: 1, gap: space.xs },
  meta: { ...font.label, color: colors.mutedForeground },
}))
