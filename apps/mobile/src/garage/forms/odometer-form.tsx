import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert, Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { ScrollScreen } from '../../components/ui/screen'
import { font } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'
import { useSetOdometer } from '../queries'
import { editable, odometerFrom } from './field-values'
import { OdometerField } from './fields'
import type { FormTarget } from './form-target'

export function OdometerForm({ bike }: FormTarget) {
  const styles = useStyles()
  const { back } = useRouter()
  const { mutate, isPending } = useSetOdometer()
  const [odometer, setOdometer] = useState(() =>
    editable(Math.round(bike.odometerKm))
  )
  const odometerKm = odometerFrom(odometer)
  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <OdometerField value={odometer} onChange={setOdometer} />
        <Text style={styles.hint}>{strings.garage.odometerHint}</Text>
      </Card>
      <Button
        size='lg'
        disabled={isPending || odometerKm === null}
        onPress={() =>
          mutate(
            { bikeId: bike.id, odometerKm: odometerKm ?? bike.odometerKm },
            {
              onSuccess: () => back(),
              onError: () => Alert.alert(strings.garage.saveError),
            }
          )
        }
      >
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.garage.save}</ButtonText>
      </Button>
    </ScrollScreen>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
