import { File, Paths } from 'expo-file-system'
import { router } from 'expo-router'
import * as Sharing from 'expo-sharing'
import { Alert, View } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../../components/ui/button'
import { space } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { buildGpx } from '../../storage/analysis'
import { createStyles } from '../../theme/use-theme'
import { useDeleteRide } from '../queries'

const fileNameOf = (title: string) =>
  title
    .replace(/[^\w\s.-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase() || 'rodada'

const shareGpx = async (rideId: string) => {
  const found = await buildGpx(rideId)
  if (found === null) return
  const file = new File(Paths.cache, `${fileNameOf(found.name)}.gpx`)
  await file.write(found.gpx)
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/gpx+xml',
    dialogTitle: strings.rides.summary.export,
  })
}

export function RideActions({ rideId }: { rideId: string }) {
  const styles = useStyles()
  return (
    <View style={styles.actions}>
      <Button
        style={styles.action}
        variant='outline'
        size='sm'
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
        size='sm'
        variant='outline'
        onPress={() => void shareGpx(rideId)}
      >
        <ButtonIcon
          name={{
            ios: 'square.and.arrow.down',
            android: 'download',
            web: 'download',
          }}
        />
        <ButtonText>{strings.rides.summary.export}</ButtonText>
      </Button>
      <Button
        style={styles.action}
        size='sm'
        variant='outline'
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
