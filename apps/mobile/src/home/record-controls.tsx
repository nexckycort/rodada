import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { Alert, Text, View } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { font, radius, space } from '../components/ui/tokens'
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
    router.replace({ pathname: '/ride/[id]', params: { id: rideId } })
  }
  return (
    <View style={styles.controls}>
      {phase !== 'moving' ? <RecordingStopButton /> : null}
      <View style={styles.row}>
        <Button
          size='xl'
          variant={paused ? 'default' : 'secondary'}
          style={styles.pause}
          accessibilityLabel={
            paused ? strings.rides.record.resume : strings.rides.record.pause
          }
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
        </Button>
        <HoldToFinish onFinish={() => void onFinish()} />
      </View>
      <Text style={styles.holdHint}>{strings.rides.record.holdToFinish}</Text>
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

const useStyles = createStyles((colors) => ({
  start: { minHeight: 64 },
  controls: { gap: space.xs },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    gap: space.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: space.lg,
  },
  pause: { width: 80, height: 80, borderRadius: radius.full },
  holdHint: {
    ...font.label,
    fontSize: 11,
    color: colors.mutedForeground,
    textAlign: 'center',
    marginTop: space.sm,
  },
}))
