import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { Icon } from '../components/ui/icon'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { stopLiveShare, useLiveShare } from './live-share'

export function LiveBanner() {
  const stopping = useLiveShare((state) => state.share?.stopping ?? null)
  if (stopping === null) return null
  return stopping ? <StoppingBanner /> : <ActiveBanner />
}

function ActiveBanner() {
  const styles = useStyles()
  const waiting = useLiveShare((state) => state.waiting)
  return (
    <View style={styles.banner}>
      <BannerText>
        {waiting ? strings.live.bannerWaiting : strings.live.banner}
      </BannerText>
      <Button size='sm' variant='ghost' onPress={() => void stopLiveShare()}>
        <ButtonText>{strings.live.stop}</ButtonText>
      </Button>
    </View>
  )
}

function StoppingBanner() {
  const styles = useStyles()
  const signedOut = useLiveShare((state) => state.waiting)
  if (signedOut) return <SignInBanner />
  return (
    <View style={styles.banner}>
      <BannerText>{strings.live.bannerStopping}</BannerText>
    </View>
  )
}

function SignInBanner() {
  const styles = useStyles()
  return (
    <View style={styles.banner}>
      <BannerText>{strings.live.bannerSignIn}</BannerText>
      <Button
        size='sm'
        variant='ghost'
        onPress={() => router.push('/account/sign-in')}
      >
        <ButtonText>{strings.account.signIn}</ButtonText>
      </Button>
    </View>
  )
}

function BannerText({ children }: { children: string }) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <>
      <Icon
        name={{
          ios: 'dot.radiowaves.left.and.right',
          android: 'sensors',
          web: 'sensors',
        }}
        size={18}
        tintColor={colors.primary}
      />
      <Text accessibilityLiveRegion='polite' style={styles.text}>
        {children}
      </Text>
    </>
  )
}

const useStyles = createStyles((colors) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 48,
    paddingLeft: space.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySubtle,
  },
  text: { ...font.label, flex: 1, color: colors.foreground },
}))
