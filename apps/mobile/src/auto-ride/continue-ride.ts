import { recoverActiveRide, useRecorder } from '../recording/recorder'
import { reopenRide } from '../storage/reopen'
import { forgetEndedAlone } from './auto-end'

export const continueRide = async (rideId: string) => {
  await reopenRide(rideId, Date.now())
  await recoverActiveRide()
  if (useRecorder.getState().rideId !== rideId)
    throw new Error('ride-not-continued')
  await forgetEndedAlone()
}
