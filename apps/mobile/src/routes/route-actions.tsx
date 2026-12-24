import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Alert, View } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { useDeleteRoute } from './queries'
import type { SavedRoute } from './route-row'
import { shareRoute } from './share-route'

export function RouteActions({ route }: { route: SavedRoute }) {
  const styles = useStyles()
  const { push } = useRouter()
  const { mutate, isPending } = useMutation({
    mutationFn: (hidden: boolean) => shareRoute(route, hidden),
    onError: () => Alert.alert(strings.routes.shareError),
  })
  const onShare = () => {
    if (route.source === 'gpx') return mutate(false)
    Alert.alert(strings.routes.hideEndsTitle, strings.routes.hideEndsBody, [
      { text: strings.common.cancel, style: 'cancel' },
      { text: strings.routes.shareWhole, onPress: () => mutate(false) },
      { text: strings.routes.hideEnds, onPress: () => mutate(true) },
    ])
  }
  return (
    <View style={styles.actions}>
      <Button
        size='sm'
        variant='outline'
        style={styles.action}
        disabled={isPending}
        onPress={onShare}
      >
        <ButtonIcon
          name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
        />
        <ButtonText>{strings.routes.share}</ButtonText>
      </Button>
      <Button
        size='sm'
        variant='outline'
        style={styles.action}
        onPress={() =>
          push({ pathname: '/route/[id]/rename', params: { id: route.id } })
        }
      >
        <ButtonIcon name={{ ios: 'pencil', android: 'edit', web: 'edit' }} />
        <ButtonText>{strings.routes.rename}</ButtonText>
      </Button>
    </View>
  )
}

export function DeleteRouteButton({ routeId }: { routeId: string }) {
  const { back } = useRouter()
  const { mutate, isPending } = useDeleteRoute(routeId)
  const confirmDelete = () =>
    Alert.alert(strings.routes.deleteTitle, strings.routes.deleteBody, [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: strings.common.delete,
        style: 'destructive',
        onPress: () => mutate(undefined, { onSuccess: () => back() }),
      },
    ])
  return (
    <Button variant='ghost' disabled={isPending} onPress={confirmDelete}>
      <ButtonIcon name={{ ios: 'trash', android: 'delete', web: 'delete' }} />
      <ButtonText>{strings.routes.delete}</ButtonText>
    </Button>
  )
}

const useStyles = createStyles(() => ({
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1, paddingHorizontal: space.sm },
}))
