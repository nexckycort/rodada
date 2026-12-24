import { useRouter } from 'expo-router'
import { Alert } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { strings } from '../i18n/strings'
import type { RideDetail } from '../storage/rides'
import { useSaveRideAsRoute } from './queries'

export function SaveAsRouteButton({ ride }: { ride: RideDetail }) {
  const { push } = useRouter()
  const { mutate, isPending } = useSaveRideAsRoute()
  const onSave = () =>
    mutate(ride, {
      onSuccess: (id) =>
        id === null
          ? Alert.alert(strings.routes.fromRideError)
          : push({ pathname: '/route/[id]', params: { id } }),
      onError: () => Alert.alert(strings.routes.fromRideError),
    })
  return (
    <Button size='sm' variant='outline' disabled={isPending} onPress={onSave}>
      {isPending ? (
        <ButtonSpinner />
      ) : (
        <ButtonIcon name={{ ios: 'map', android: 'route', web: 'route' }} />
      )}
      <ButtonText>{strings.routes.fromRide}</ButtonText>
    </Button>
  )
}
