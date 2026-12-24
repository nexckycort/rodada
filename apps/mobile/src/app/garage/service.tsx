import { Stack } from 'expo-router'
import { FormTargetGate } from '../../garage/forms/form-target'
import { ServiceForm } from '../../garage/forms/service-form'
import { strings } from '../../i18n/strings'

export default function ServiceRoute() {
  return (
    <FormTargetGate>
      {(target) => (
        <>
          {target.entryId === null ? null : (
            <Stack.Screen
              options={{ title: strings.garage.care.editService }}
            />
          )}
          <ServiceForm {...target} />
        </>
      )}
    </FormTargetGate>
  )
}
