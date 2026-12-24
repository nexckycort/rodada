import { useState } from 'react'
import { Alert, Text } from 'react-native'
import { Card, CardTitle } from '../../components/ui/card'
import { Chip, ChipGroup } from '../../components/ui/chip'
import { DateField } from '../../components/ui/date-field'
import { ScrollScreen } from '../../components/ui/screen'
import { TextField } from '../../components/ui/text-field'
import { font } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'
import { dayAt, isoDay } from '../days'
import { DOCUMENT_KINDS, type DocumentKind, documentKind } from '../documents'
import { documentIcon } from '../icons'
import { documentLabel } from '../labels'
import {
  bikeCurrency,
  editable,
  moneyFrom,
  optionalLabel,
  optionalText,
} from './field-values'
import { MoneyField, NoteField } from './fields'
import { DeleteEntryButton, SaveEntryButton } from './form-actions'
import type { FormTarget } from './form-target'

export function DocumentForm({ bike, garage, entryId, kind }: FormTarget) {
  const styles = useStyles()
  const saved = garage.documents.find((entry) => entry.id === entryId)?.data
  const [chosen, setChosen] = useState<DocumentKind>(() =>
    documentKind(saved?.kind ?? kind ?? 'soat')
  )
  const [name, setName] = useState(saved?.name ?? '')
  const [expiresOn, setExpiresOn] = useState(() =>
    saved ? dayAt(saved.expiresOn, 12) : null
  )
  const [cost, setCost] = useState(() => editable(saved?.cost?.amount))
  const [note, setNote] = useState(saved?.note ?? '')
  const currency = saved?.cost?.currency ?? bikeCurrency(bike)

  const build = () => {
    if (chosen === 'other' && name.trim() === '') {
      Alert.alert(strings.garage.documents.needsName)
      return null
    }
    if (expiresOn === null) {
      Alert.alert(strings.garage.documents.needsDate)
      return null
    }
    return {
      type: 'document' as const,
      kind: chosen,
      name: chosen === 'other' ? optionalText(name) : null,
      expiresOn: isoDay(expiresOn),
      cost: moneyFrom(cost, currency),
      note: optionalText(note),
    }
  }

  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <CardTitle>{strings.garage.documents.kind}</CardTitle>
        <ChipGroup>
          {DOCUMENT_KINDS.map((option) => (
            <Chip
              key={option}
              icon={documentIcon(option)}
              label={documentLabel(option)}
              selected={option === chosen}
              onPress={() => setChosen(option)}
            />
          ))}
        </ChipGroup>
        {chosen === 'other' ? (
          <TextField
            label={strings.garage.fields.name}
            value={name}
            onChangeText={setName}
            maxLength={80}
          />
        ) : null}
        <DateField
          label={strings.garage.documents.expiresOn}
          value={expiresOn}
          onChange={setExpiresOn}
        />
        <Text style={styles.hint}>{strings.garage.documents.hint}</Text>
      </Card>
      <Card>
        <MoneyField
          label={optionalLabel(strings.garage.fields.cost)}
          currency={currency}
          value={cost}
          onChange={setCost}
        />
        <NoteField value={note} onChange={setNote} />
      </Card>
      <SaveEntryButton bike={bike} entryId={entryId} build={build} />
      {entryId === null ? null : <DeleteEntryButton entryId={entryId} />}
    </ScrollScreen>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
