import { View } from 'react-native'
import { Button, ButtonIcon } from '../components/ui/button'
import { Icon } from '../components/ui/icon'
import { strings } from '../i18n/strings'
import { useColors } from '../theme/use-theme'
import { stopFollowing, useFollow } from './follow-store'

export function RoutePointer({ size }: { size: number }) {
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
        size={size}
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
        size={size}
        weight='bold'
        tintColor={colors.stop}
      />
    </View>
  )
}

export function StopFollowingButton() {
  return (
    <Button
      size='icon'
      variant='ghost'
      accessibilityLabel={strings.routes.stop}
      onPress={() => void stopFollowing()}
    >
      <ButtonIcon name={{ ios: 'xmark', android: 'close', web: 'close' }} />
    </Button>
  )
}
