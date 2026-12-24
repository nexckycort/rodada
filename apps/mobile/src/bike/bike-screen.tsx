import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { CenteredMessage } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { BikeHeroImage } from './bike-hero-image'
import { useBikes } from './queries'

export function BikeScreen() {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const { push } = useRouter()
  const { isPending, isError, refetch } = useBikes()
  if (isPending)
    return (
      <View
        style={[styles.screen, styles.skeleton, { paddingTop: insets.top }]}
      >
        <Skeleton height={200} rounded='lg' />
        <Skeleton height={48} rounded='md' />
        <Skeleton height={140} rounded='lg' />
      </View>
    )
  if (isError)
    return (
      <CenteredMessage title={strings.common.loadError}>
        <Button variant='secondary' onPress={() => void refetch()}>
          <ButtonText>{strings.common.retry}</ButtonText>
        </Button>
      </CenteredMessage>
    )
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <BikeHeroImage style={styles.hero} />
      <CenteredMessage
        title={strings.bike.empty}
        body={strings.home.noBikeHint}
      >
        <Button
          size='lg'
          onPress={() =>
            push({ pathname: '/bike/[id]', params: { id: 'new' } })
          }
        >
          <ButtonIcon name={{ ios: 'plus', android: 'add', web: 'add' }} />
          <ButtonText>{strings.bike.add}</ButtonText>
        </Button>
      </CenteredMessage>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  skeleton: { gap: space.lg, padding: space.lg },
  hero: { height: 240 },
}))
