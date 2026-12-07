import { router } from 'expo-router'
import { Alert, View } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../../components/ui/button'
import { space } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'
import { useDeleteRide } from '../queries'

export function RideActions({ rideId }: { rideId: string }) {
  const styles = useStyles()
  return (
    <View style={styles.actions}>
      <Button
        style={styles.action}
        size='lg'
        onPress={() =>
          router.push({ pathname: '/ride/[id]/share', params: { id: rideId } })
        }
      >
        <ButtonIcon
          name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
        />
        <ButtonText>{strings.rides.summary.share}</ButtonText>
      </Button>
      <Button
        style={styles.action}
        size='lg'
        variant='secondary'
        onPress={() =>
          router.push({ pathname: '/ride/[id]/rename', params: { id: rideId } })
        }
      >
        <ButtonIcon name={{ ios: 'pencil', android: 'edit', web: 'edit' }} />
        <ButtonText>{strings.rides.summary.rename}</ButtonText>
      </Button>
    </View>
  )
}

export function DeleteRideAction({ rideId }: { rideId: string }) {
  const deleteRide = useDeleteRide(rideId)
  const confirmDelete = () =>
    Alert.alert(
      strings.rides.summary.deleteTitle,
      strings.rides.summary.deleteBody,
      [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: strings.common.delete,
          style: 'destructive',
          onPress: () =>
            deleteRide.mutate(undefined, { onSuccess: () => router.back() }),
        },
      ]
    )
  return (
    <Button
      size='lg'
      variant='ghost'
      disabled={deleteRide.isPending}
      onPress={confirmDelete}
    >
      <ButtonIcon name={{ ios: 'trash', android: 'delete', web: 'delete' }} />
      <ButtonText>{strings.rides.summary.delete}</ButtonText>
    </Button>
  )
}

const useStyles = createStyles(() => ({
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1, paddingHorizontal: space.sm },
}))
