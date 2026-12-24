import { useState } from 'react'
import { Card, CardTitle } from '../../components/ui/card'
import { Chip, ChipGroup } from '../../components/ui/chip'
import { DateField } from '../../components/ui/date-field'
import { ScrollScreen } from '../../components/ui/screen'
import { TextField } from '../../components/ui/text-field'
import { strings } from '../../i18n/strings'
import { useToday } from '../../papers/use-today'
import { careIntervals } from '../care-plan'
import { serviceIcon } from '../icons'
import { serviceLabel } from '../labels'
import { isCustomKind, SERVICE_KINDS } from '../service-kinds'
import {
  bikeCurrency,
  editable,
  initialOdometer,
  moneyFrom,
  odometerFrom,
  optionalLabel,
  optionalText,
} from './field-values'
import { MoneyField, NoteField, OdometerField } from './fields'
import { DeleteEntryButton, SaveEntryButton } from './form-actions'
import type { FormTarget } from './form-target'

export function ServiceForm({ bike, garage, entryId, kind }: FormTarget) {
  const today = useToday()
  const saved = garage.services.find((entry) => entry.id === entryId)?.data
  const [chosen, setChosen] = useState(saved?.kind ?? kind ?? 'oil')
  const [date, setDate] = useState(() =>
    saved ? new Date(saved.performedAt) : new Date()
  )
  const [odometer, setOdometer] = useState(() => initialOdometer(bike, saved))
  const [cost, setCost] = useState(() => editable(saved?.cost?.amount))
  const [workshop, setWorkshop] = useState(saved?.workshop ?? '')
  const [note, setNote] = useState(saved?.note ?? '')
  const currency = saved?.cost?.currency ?? bikeCurrency(bike)
  const custom = careIntervals(garage.plans).filter((plan) =>
    isCustomKind(plan.kind)
  )
  const kinds: readonly { kind: string; name: string | null }[] = [
    ...SERVICE_KINDS.map((known) => ({ kind: known, name: null })),
    ...custom,
  ]
  const options = kinds.some((option) => option.kind === chosen)
    ? kinds
    : [{ kind: chosen, name: null }, ...kinds]

  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <DateField
          label={strings.garage.fields.date}
          value={date}
          onChange={setDate}
          maximumDate={today}
        />
        <OdometerField value={odometer} onChange={setOdometer} />
        <MoneyField
          label={optionalLabel(strings.garage.fields.cost)}
          currency={currency}
          value={cost}
          onChange={setCost}
        />
      </Card>
      <Card>
        <CardTitle>{strings.garage.care.kind}</CardTitle>
        <ChipGroup>
          {options.map((option) => (
            <Chip
              key={option.kind}
              icon={serviceIcon(option.kind)}
              label={serviceLabel(option.kind, option.name)}
              selected={option.kind === chosen}
              onPress={() => setChosen(option.kind)}
            />
          ))}
        </ChipGroup>
      </Card>
      <Card>
        <TextField
          label={optionalLabel(strings.garage.fields.workshop)}
          value={workshop}
          onChangeText={setWorkshop}
          maxLength={120}
        />
        <NoteField value={note} onChange={setNote} />
      </Card>
      <SaveEntryButton
        bike={bike}
        entryId={entryId}
        build={() => ({
          type: 'service',
          kind: chosen,
          performedAt: date.getTime(),
          odometerKm: odometerFrom(odometer),
          cost: moneyFrom(cost, currency),
          workshop: optionalText(workshop),
          note: optionalText(note),
        })}
      />
      {entryId === null ? null : <DeleteEntryButton entryId={entryId} />}
    </ScrollScreen>
  )
}
