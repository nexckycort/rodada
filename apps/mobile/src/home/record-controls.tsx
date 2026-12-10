import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { Alert, View } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { rideKeys } from '../rides/queries'
import { createStyles } from '../theme/use-theme'
import { HoldToFinish } from './hold-to-finish'
import { RecordingStopButton } from './recording-stop-button'

export function RecordControls() {
  const styles = useStyles()
  const status = useRecorder((state) => state.status)
  const phase = useRecorder((state) => state.phase)
  const ready = useRecorder((state) => state.ready)
  const queryClient = useQueryClient()

  if (status === 'idle')
    return (
      <Button
        size='xl'
        style={styles.start}
        accessibilityLabel={strings.rides.record.start}
        disabled={!ready}
        onPress={() =>
          void useRecorder
            .getState()
            .start()
            .catch(() => Alert.alert(strings.rides.record.startError))
        }
      >
        <ButtonIcon
          name={{
            ios: 'record.circle.fill',
            android: 'radio_button_checked',
            web: 'radio_button_checked',
          }}
        />
        <ButtonText>{strings.rides.record.start}</ButtonText>
      </Button>
    )

  if (status === 'finishing')
    return (
      <Button size='xl' variant='secondary' disabled>
        <ButtonSpinner />
        <ButtonText>{strings.rides.record.status.finishing}</ButtonText>
      </Button>
    )

  const paused = phase === 'paused'
  const onFinish = async () => {
    const rideId = await useRecorder
      .getState()
      .finish()
      .catch(() => null)
    if (rideId === null) {
      Alert.alert(strings.recording.finishError)
      return
    }
    await queryClient.invalidateQueries({ queryKey: rideKeys.all })
    router.push({ pathname: '/ride/[id]', params: { id: rideId } })
  }
  return (
    <View style={styles.controls}>
      {phase !== 'moving' ? <RecordingStopButton /> : null}
      <View style={styles.row}>
        <Button
          size='xl'
          variant={paused ? 'default' : 'secondary'}
          style={styles.grow}
          onPress={() =>
            paused
              ? useRecorder.getState().resume()
              : useRecorder.getState().pause()
          }
        >
          <ButtonIcon
            name={
              paused
                ? { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
                : { ios: 'pause.fill', android: 'pause', web: 'pause' }
            }
          />
          <ButtonText>
            {paused ? strings.rides.record.resume : strings.rides.record.pause}
          </ButtonText>
        </Button>
        <HoldToFinish onFinish={() => void onFinish()} />
      </View>
      {paused ? (
        <Button size='sm' variant='ghost' onPress={confirmDiscard}>
          <ButtonText>{strings.rides.record.discard}</ButtonText>
        </Button>
      ) : null}
    </View>
  )
}

const confirmDiscard = () =>
  Alert.alert(
    strings.rides.record.discardTitle,
    strings.rides.record.discardBody,
    [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: strings.rides.record.discard,
        style: 'destructive',
        onPress: () =>
          void useRecorder
            .getState()
            .discard()
            .catch(() => undefined),
      },
    ]
  )

const useStyles = createStyles(() => ({
  start: { minHeight: 64 },
  controls: { gap: space.xs },
  row: { flexDirection: 'row', gap: space.sm },
  grow: { flex: 1 },
}))
