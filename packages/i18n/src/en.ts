import { enAccount } from './en-account.ts'
import { enBike } from './en-bike.ts'
import { enCommon } from './en-common.ts'
import { enHome } from './en-home.ts'
import { enOnboarding } from './en-onboarding.ts'
import { enPapers } from './en-papers.ts'
import { enRecording } from './en-recording.ts'
import { enRides } from './en-rides.ts'
import { enSettings } from './en-settings.ts'
import { enStops } from './en-stops.ts'
import { enVehicle } from './en-vehicle.ts'
import type { Strings } from './es.ts'

export const en: Strings = {
  appName: 'Rodada',
  common: enCommon,
  home: enHome,
  recording: enRecording,
  rides: enRides,
  stops: enStops,
  bike: enBike,
  papers: enPapers,
  settings: enSettings,
  account: enAccount,
  onboarding: enOnboarding,
  vehicle: enVehicle,
}
