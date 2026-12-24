import { queryClient } from '../components/query-client'
import { useRecorder } from '../recording/recorder'
import { rideKeys } from '../rides/queries'
import { notARide } from './plan'

export const dropNotARide = async () => {
  const recorder = useRecorder.getState()
  if (recorder.status !== 'recording' || recorder.startedAt === null) return
  if (notARide(recorder.startedAt, Date.now()) === 'discard')
    await recorder.discard()
  else await recorder.finish()
  await queryClient.invalidateQueries({ queryKey: rideKeys.all })
}
