import { useState } from 'react'
import { Alert } from 'react-native'
import { Card, CardTitle } from '../../components/ui/card'
import { Chip, ChipGroup } from '../../components/ui/chip'
import { DateField } from '../../components/ui/date-field'
import { ScrollScreen } from '../../components/ui/screen'
import { strings } from '../../i18n/strings'
import { useToday } from '../../papers/use-today'
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  expenseCategory,
} from '../costs'
import { costIcon } from '../icons'
import { categoryLabel } from '../labels'
import { bikeCurrency, editable, moneyFrom, optionalText } from './field-values'
import { MoneyField, NoteField } from './fields'
import { DeleteEntryButton, SaveEntryButton } from './form-actions'
import type { FormTarget } from './form-target'

export function ExpenseForm({ bike, garage, entryId }: FormTarget) {
  const today = useToday()
  const saved = garage.expenses.find((entry) => entry.id === entryId)?.data
  const [category, setCategory] = useState<ExpenseCategory>(
    saved ? expenseCategory(saved.category) : 'parking'
  )
  const [date, setDate] = useState(() =>
    saved ? new Date(saved.spentAt) : new Date()
  )
  const [amount, setAmount] = useState(() => editable(saved?.amount.amount))
  const [note, setNote] = useState(saved?.note ?? '')
  const currency = saved?.amount.currency ?? bikeCurrency(bike)

  const build = () => {
    const spent = moneyFrom(amount, currency)
    if (spent === null || spent.amount === 0) {
      Alert.alert(strings.garage.costs.needsAmount)
      return null
    }
    return {
      type: 'expense' as const,
      category,
      spentAt: date.getTime(),
      amount: spent,
      note: optionalText(note),
    }
  }

  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <MoneyField
          label={strings.garage.costs.amount}
          currency={currency}
          value={amount}
          onChange={setAmount}
        />
        <DateField
          label={strings.garage.fields.date}
          value={date}
          onChange={setDate}
          maximumDate={today}
        />
      </Card>
      <Card>
        <CardTitle>{strings.garage.costs.category}</CardTitle>
        <ChipGroup>
          {EXPENSE_CATEGORIES.map((option) => (
            <Chip
              key={option}
              icon={costIcon(option)}
              label={categoryLabel(option)}
              selected={option === category}
              onPress={() => setCategory(option)}
            />
          ))}
        </ChipGroup>
        <NoteField value={note} onChange={setNote} />
      </Card>
      <SaveEntryButton bike={bike} entryId={entryId} build={build} />
      {entryId === null ? null : <DeleteEntryButton entryId={entryId} />}
    </ScrollScreen>
  )
}
