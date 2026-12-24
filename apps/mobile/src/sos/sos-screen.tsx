import { useMutation } from '@tanstack/react-query'
import { Alert, Linking, Text } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { font } from '../components/ui/tokens'
import { region, strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { alertContacts } from './alert-contacts'
import { useSosContacts } from './contacts'
import { ContactsSection } from './contacts-section'
import { emergencyNumber } from './emergency'

export function SosScreen() {
  const styles = useStyles()
  const hasContacts = useSosContacts((state) => state.contacts.length > 0)
  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <CardTitle>{strings.sos.alertTitle}</CardTitle>
        <Text style={styles.body}>
          {hasContacts ? strings.sos.alertHint : strings.sos.noContactsHint}
        </Text>
        {hasContacts ? <AlertButton /> : null}
        <CallButton />
      </Card>
      <ContactsSection />
    </ScrollScreen>
  )
}

function AlertButton() {
  const { mutate, isPending } = useMutation({
    networkMode: 'always',
    mutationFn: alertContacts,
    onError: () => Alert.alert(strings.sos.alertError),
  })
  return (
    <Button
      size='xl'
      variant='destructive'
      disabled={isPending}
      onPress={() => mutate()}
    >
      {isPending ? (
        <ButtonSpinner />
      ) : (
        <ButtonIcon
          name={{ ios: 'message.fill', android: 'sms', web: 'sms' }}
        />
      )}
      <ButtonText>{strings.sos.alert}</ButtonText>
    </Button>
  )
}

function CallButton() {
  const number = emergencyNumber(region)
  return (
    <Button
      size='xl'
      variant='outline'
      onPress={() =>
        void Linking.openURL(`tel:${number}`).catch(() =>
          Alert.alert(strings.sos.callError(number))
        )
      }
    >
      <ButtonIcon name={{ ios: 'phone.fill', android: 'call', web: 'call' }} />
      <ButtonText>{strings.sos.call(number)}</ButtonText>
    </Button>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
}))
