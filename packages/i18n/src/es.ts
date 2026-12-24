import { esAccount } from './es-account.ts'
import { esAutoRide } from './es-auto-ride.ts'
import { esBackup } from './es-backup.ts'
import { esBike } from './es-bike.ts'
import { esCar } from './es-car.ts'
import { esCommon } from './es-common.ts'
import { esCrash } from './es-crash.ts'
import { esGarage } from './es-garage.ts'
import { esGroups } from './es-groups.ts'
import { esGuidance } from './es-guidance.ts'
import { esHome } from './es-home.ts'
import { esLean } from './es-lean.ts'
import { esLive } from './es-live.ts'
import { esOfflineMaps } from './es-offline-maps.ts'
import { esOnboarding } from './es-onboarding.ts'
import { esPicoYPlaca } from './es-pico-y-placa.ts'
import { esPlan } from './es-plan.ts'
import { esRecording } from './es-recording.ts'
import { esReplay } from './es-replay.ts'
import { esRides } from './es-rides.ts'
import { esRoutes } from './es-routes.ts'
import { esSettings } from './es-settings.ts'
import { esSos } from './es-sos.ts'
import { esStops } from './es-stops.ts'
import { esVehicle } from './es-vehicle.ts'
import { esWidget } from './es-widget.ts'

export const es = {
  appName: 'Rodada',
  common: esCommon,
  garage: esGarage,
  home: esHome,
  recording: esRecording,
  rides: esRides,
  replay: esReplay,
  routes: esRoutes,
  plan: esPlan,
  guidance: esGuidance,
  stops: esStops,
  backup: esBackup,
  offlineMaps: esOfflineMaps,
  sos: esSos,
  lean: esLean,
  live: esLive,
  groups: esGroups,
  autoRide: esAutoRide,
  crash: esCrash,
  car: esCar,
  bike: esBike,
  settings: esSettings,
  account: esAccount,
  onboarding: esOnboarding,
  vehicle: esVehicle,
  picoYPlaca: esPicoYPlaca,
  widget: esWidget,
}

export type Strings = typeof es
