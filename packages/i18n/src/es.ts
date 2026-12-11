import { esAccount } from './es-account.ts'
import { esBike } from './es-bike.ts'
import { esCommon } from './es-common.ts'
import { esOnboarding } from './es-onboarding.ts'
import { esPapers } from './es-papers.ts'
import { esRecording } from './es-recording.ts'
import { esRides } from './es-rides.ts'
import { esSettings } from './es-settings.ts'
import { esStops } from './es-stops.ts'

export const es = {
  appName: 'Rodada',
  common: esCommon,
  recording: esRecording,
  rides: esRides,
  stops: esStops,
  bike: esBike,
  papers: esPapers,
  settings: esSettings,
  account: esAccount,
  onboarding: esOnboarding,
}

export type Strings = typeof es
