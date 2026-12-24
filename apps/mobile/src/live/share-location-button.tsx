import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { Alert } from 'react-native'
import { useSession } from '../auth/session'
import { Button, ButtonIcon, ButtonSpinner } from '../components/ui/button'
import { strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { useRecorder } from '../recording/recorder'
import { useLiveShare } from './live-share'
import { goLive, shareCurrentLocation, shareLiveLink } from './share-location'

export function ShareLocationButton() {
  const recording = useRecorder((state) => state.status === 'recording')
  const url = useLiveShare((state) =>
    state.share && !state.share.stopping ? state.share.url : null
  )
  if (url !== null) return <SendLinkButton url={url} />
  return hasBackend && recording ? <ChooseButton /> : <ShareNowButton />
}

function SendLinkButton({ url }: { url: string }) {
  return (
    <Button
      size='icon'
      accessibilityLabel={strings.live.sendLink}
      onPress={() => void shareLiveLink(url)}
    >
      <ShareIcon />
    </Button>
  )
}

function ShareNowButton() {
  const now = useShareNow()
  return (
    <Button
      size='icon'
      variant='secondary'
      disabled={now.isPending}
      accessibilityLabel={strings.rides.record.shareLocation}
      onPress={() => now.mutate()}
    >
      {now.isPending ? <ButtonSpinner /> : <ShareIcon />}
    </Button>
  )
}

function ChooseButton() {
  const now = useShareNow()
  const live = useMutation({
    mutationFn: goLive,
    onError: () => Alert.alert(strings.live.startError),
  })
  const busy = now.isPending || live.isPending
  const onLive = () =>
    useSession.getState().user ? live.mutate() : offerAccount()
  return (
    <Button
      size='icon'
      variant='secondary'
      disabled={busy}
      accessibilityLabel={strings.live.button}
      onPress={() =>
        Alert.alert(strings.live.chooseTitle, strings.live.chooseBody, [
          { text: strings.common.cancel, style: 'cancel' },
          { text: strings.live.now, onPress: () => now.mutate() },
          { text: strings.live.live, onPress: onLive },
        ])
      }
    >
      {busy ? <ButtonSpinner /> : <ShareIcon />}
    </Button>
  )
}

const useShareNow = () =>
  useMutation({
    mutationFn: shareCurrentLocation,
    onError: () => Alert.alert(strings.rides.record.shareLocationError),
  })

const offerAccount = () =>
  Alert.alert(strings.live.accountTitle, strings.live.accountBody, [
    { text: strings.common.cancel, style: 'cancel' },
    {
      text: strings.account.signIn,
      onPress: () => router.push('/account/sign-in'),
    },
  ])

function ShareIcon() {
  return (
    <ButtonIcon
      name={{
        ios: 'location.circle',
        android: 'share_location',
        web: 'share_location',
      }}
    />
  )
}
