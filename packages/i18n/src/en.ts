import { enAccount } from './en-account.ts'
import { enAutoRide } from './en-auto-ride.ts'
import { enBackup } from './en-backup.ts'
import { enBike } from './en-bike.ts'
import { enCar } from './en-car.ts'
import { enCommon } from './en-common.ts'
import { enCrash } from './en-crash.ts'
import { enGarage } from './en-garage.ts'
import { enGroups } from './en-groups.ts'
import { enGuidance } from './en-guidance.ts'
import { enHome } from './en-home.ts'
import { enLean } from './en-lean.ts'
import { enLive } from './en-live.ts'
import { enOfflineMaps } from './en-offline-maps.ts'
import { enOnboarding } from './en-onboarding.ts'
import { enPicoYPlaca } from './en-pico-y-placa.ts'
import { enPlan } from './en-plan.ts'
import { enRecording } from './en-recording.ts'
import { enReplay } from './en-replay.ts'
import { enRides } from './en-rides.ts'
import { enRoutes } from './en-routes.ts'
import { enSettings } from './en-settings.ts'
import { enSos } from './en-sos.ts'
import { enStops } from './en-stops.ts'
import { enVehicle } from './en-vehicle.ts'
import { enWidget } from './en-widget.ts'
import type { Strings } from './es.ts'

export const en: Strings = {
  appName: 'Rodada',
  common: enCommon,
  garage: enGarage,
  home: enHome,
  recording: enRecording,
  rides: enRides,
  replay: enReplay,
  routes: enRoutes,
  plan: enPlan,
  guidance: enGuidance,
  stops: enStops,
  backup: enBackup,
  offlineMaps: enOfflineMaps,
  sos: enSos,
  lean: enLean,
  live: enLive,
  groups: enGroups,
  autoRide: enAutoRide,
  crash: enCrash,
  car: enCar,
  bike: enBike,
  settings: enSettings,
  account: enAccount,
  onboarding: enOnboarding,
  vehicle: enVehicle,
  picoYPlaca: enPicoYPlaca,
  widget: enWidget,
}
