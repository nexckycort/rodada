import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useRef } from 'react'
import { Alert } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { rideKeys } from '../rides/queries'
import { prepareRecordingStop } from '../storage/stops'

export function RecordingStopButton() {
  const { push } = useRouter()
  const queryClient = useQueryClient()
  const stopId = useRef<string | null>(null)
  const hasPosition = useRecorder((state) => state.lastSample !== null)
  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      const recording = useRecorder.getState()
      if (recording.status !== 'recording' || recording.phase === 'moving')
        return null
      if (!recording.rideId || !recording.lastSample) return null
      stopId.current ??= await prepareRecordingStop(
        recording.rideId,
        recording.lastSample
      )
      await queryClient.invalidateQueries({ queryKey: rideKeys.all })
      return { id: recording.rideId, stopId: stopId.current }
    },
    onSuccess: (params) => {
      if (params) push({ pathname: '/ride/[id]/stop/[stopId]/photos', params })
    },
    onError: () => Alert.alert(strings.stops.photoError),
  })
  return (
    <Button
      variant='secondary'
      disabled={!hasPosition || isPending}
      onPress={() => mutate()}
    >
      {isPending ? (
        <ButtonSpinner />
      ) : (
        <ButtonIcon
          name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
        />
      )}
      <ButtonText>{strings.rides.record.stopPhotos}</ButtonText>
    </Button>
  )
}
