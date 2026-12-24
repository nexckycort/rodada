import { Stack } from 'expo-router'
import { FormTargetGate } from '../../garage/forms/form-target'
import { FuelForm } from '../../garage/forms/fuel-form'
import { strings } from '../../i18n/strings'

export default function FuelRoute() {
  return (
    <FormTargetGate>
      {(target) => (
        <>
          {target.entryId === null ? null : (
            <Stack.Screen options={{ title: strings.garage.fuel.edit }} />
          )}
          <FuelForm {...target} />
        </>
      )}
    </FormTargetGate>
  )
}
