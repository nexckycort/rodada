import { useMutation } from '@tanstack/react-query'
import { Alert, Linking } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { region, strings } from '../i18n/strings'
import { alertContacts } from './alert-contacts'
import { emergencyNumber } from './emergency'

export function AlertButton() {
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

export function CallButton() {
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
