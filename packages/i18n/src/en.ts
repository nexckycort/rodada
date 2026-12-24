import { enAccount } from './en-account.ts'
import { enBackup } from './en-backup.ts'
import { enBike } from './en-bike.ts'
import { enCommon } from './en-common.ts'
import { enGarage } from './en-garage.ts'
import { enGuidance } from './en-guidance.ts'
import { enHome } from './en-home.ts'
import { enLive } from './en-live.ts'
import { enOfflineMaps } from './en-offline-maps.ts'
import { enOnboarding } from './en-onboarding.ts'
import { enPlan } from './en-plan.ts'
import { enRecording } from './en-recording.ts'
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
  routes: enRoutes,
  plan: enPlan,
  guidance: enGuidance,
  stops: enStops,
  backup: enBackup,
  offlineMaps: enOfflineMaps,
  sos: enSos,
  live: enLive,
  bike: enBike,
  settings: enSettings,
  account: enAccount,
  onboarding: enOnboarding,
  vehicle: enVehicle,
  widget: enWidget,
}
