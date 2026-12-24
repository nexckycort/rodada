import { AppRegistry } from 'react-native'
import { recordUnderHold } from '../auto-ride/hold'
import { driveCar } from './drive'
import { carNative } from './native'

const CAR_TASK = 'RodadaCar'

const RIDE_TASK = 'RodadaCarRide'

export const registerCar = () => {
  if (carNative === null) return
  AppRegistry.registerHeadlessTask(CAR_TASK, () => driveCar)
  AppRegistry.registerHeadlessTask(RIDE_TASK, () => recordUnderHold)
}
