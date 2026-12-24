import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { Icon } from '../components/ui/icon'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { createStyles, useColors } from '../theme/use-theme'
import { stopFollowing, useFollow } from './follow-store'
import { followText } from './follow-text'
import { useRoadDistance } from './use-road-distance'

export function RoutePanel() {
  const following = useFollow((state) => state.session !== null)
  const idle = useRecorder((state) => state.status === 'idle')
  if (following) return <FollowBanner />
  return idle ? <PickRouteButton /> : null
}

function PickRouteButton() {
  const { push } = useRouter()
  return (
    <Button size='sm' variant='outline' onPress={() => push('/routes')}>
      <ButtonIcon name={{ ios: 'map', android: 'route', web: 'route' }} />
      <ButtonText>{strings.routes.pick}</ButtonText>
    </Button>
  )
}

function FollowBanner() {
  const styles = useStyles()
  const distance = useRoadDistance()
  const avgKmh = useRecorder((state) => state.live.avgMovingKmh)
  const name = useFollow((state) => state.session?.route.name)
  const text = useFollow(
    (state) =>
      state.session &&
      followText(state.session, avgKmh, distance, strings.routes)
  )
  const alert = useFollow(
    (state) =>
      state.session?.progress.phase === 'offRoute' ||
      state.session?.progress.wrongWay === true
  )
  return (
    <View style={[styles.banner, alert ? styles.alert : null]}>
      <Pointer />
      <View accessible style={styles.text}>
        <Text style={styles.status}>{text}</Text>
        <Text numberOfLines={1} style={styles.name}>
          {name}
        </Text>
      </View>
      <Button
        size='icon'
        variant='ghost'
        accessibilityLabel={strings.routes.stop}
        onPress={() => void stopFollowing()}
      >
        <ButtonIcon name={{ ios: 'xmark', android: 'close', web: 'close' }} />
      </Button>
    </View>
  )
}

function Pointer() {
  const colors = useColors()
  const turn = useFollow((state) => {
    const progress = state.session?.progress
    if (!progress?.back || progress.heading === null) return null
    return Math.round(progress.back.bearing - progress.heading)
  })
  if (turn === null)
    return (
      <Icon
        name={{ ios: 'map', android: 'route', web: 'route' }}
        size={26}
        tintColor={colors.stop}
      />
    )
  return (
    <View style={{ transform: [{ rotate: `${turn}deg` }] }}>
      <Icon
        name={{
          ios: 'arrow.up',
          android: 'arrow_upward',
          web: 'arrow_upward',
        }}
        size={30}
        weight='bold'
        tintColor={colors.stop}
      />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 56,
    paddingLeft: space.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.muted,
  },
  alert: { borderColor: colors.warning, borderWidth: 2 },
  text: { flex: 1, paddingVertical: space.sm },
  status: { ...font.body, fontWeight: '700', color: colors.foreground },
  name: { ...font.label, color: colors.mutedForeground },
}))
