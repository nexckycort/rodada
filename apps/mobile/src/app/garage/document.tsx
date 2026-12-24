import { Stack } from 'expo-router'
import { DocumentForm } from '../../garage/forms/document-form'
import { FormTargetGate } from '../../garage/forms/form-target'
import { strings } from '../../i18n/strings'

export default function DocumentRoute() {
  return (
    <FormTargetGate>
      {(target) => (
        <>
          {target.entryId === null ? null : (
            <Stack.Screen options={{ title: strings.garage.documents.edit }} />
          )}
          <DocumentForm {...target} />
        </>
      )}
    </FormTargetGate>
  )
}
