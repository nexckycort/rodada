import { Stack } from 'expo-router'
import { ExpenseForm } from '../../garage/forms/expense-form'
import { FormTargetGate } from '../../garage/forms/form-target'
import { strings } from '../../i18n/strings'

export default function ExpenseRoute() {
  return (
    <FormTargetGate>
      {(target) => (
        <>
          {target.entryId === null ? null : (
            <Stack.Screen options={{ title: strings.garage.costs.edit }} />
          )}
          <ExpenseForm {...target} />
        </>
      )}
    </FormTargetGate>
  )
}
