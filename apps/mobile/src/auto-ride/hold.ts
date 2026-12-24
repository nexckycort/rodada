import { AppState } from 'react-native'
import { startLocationUpdates } from '../recording/location'
import { recoverActiveRide, useRecorder } from '../recording/recorder'
import { serviceHold } from '../recording/service-hold'

export const recordUnderHold = async () => {
  serviceHold.active = true
  await recoverActiveRide()
  await useRecorder
    .getState()
    .start()
    .catch(() => undefined)
  await untilRecorderHoldsItself()
  serviceHold.active = false
}

const untilRecorderHoldsItself = () =>
  new Promise<void>((resolve) => {
    const leave = () => {
      stopRecorder()
      appState.remove()
      resolve()
    }
    const takeOver = async () => {
      if (AppState.currentState !== 'active' || !serviceHold.active) return
      serviceHold.active = false
      const taken = await startLocationUpdates(
        useRecorder.getState().phase
      ).then(
        () => true,
        () => false
      )
      if (taken) return leave()
      serviceHold.active = true
    }
    const stopRecorder = useRecorder.subscribe((state) => {
      if (state.status === 'idle') leave()
    })
    const appState = AppState.addEventListener('change', () => void takeOver())
    if (useRecorder.getState().status === 'idle') leave()
    else void takeOver()
  })
