import { esAccount } from './es-account.ts'
import { esBackup } from './es-backup.ts'
import { esBike } from './es-bike.ts'
import { esCommon } from './es-common.ts'
import { esGarage } from './es-garage.ts'
import { esGuidance } from './es-guidance.ts'
import { esHome } from './es-home.ts'
import { esLive } from './es-live.ts'
import { esOfflineMaps } from './es-offline-maps.ts'
import { esOnboarding } from './es-onboarding.ts'
import { esPlan } from './es-plan.ts'
import { esRecording } from './es-recording.ts'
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
  routes: esRoutes,
  plan: esPlan,
  guidance: esGuidance,
  stops: esStops,
  backup: esBackup,
  offlineMaps: esOfflineMaps,
  sos: esSos,
  live: esLive,
  bike: esBike,
  settings: esSettings,
  account: esAccount,
  onboarding: esOnboarding,
  vehicle: esVehicle,
  widget: esWidget,
}

export type Strings = typeof es
