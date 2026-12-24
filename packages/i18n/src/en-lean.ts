import type { esLean } from './es-lean.ts'

export const enLean: typeof esLean = {
  title: 'Estimated lean angle',
  maxLeft: 'Max. left (est.)',
  maxRight: 'Max. right (est.)',
  left: 'Left',
  right: 'Right',
  range: (from: number, to: number | null) =>
    to === null ? `${from}° or more` : `${from}° to ${to}°`,
  share: (percent: number) =>
    percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`,
  rowLabel: (range: string, left: string, right: string) =>
    `${range}: left ${left}, right ${right} of the time`,
  distribution: 'Time at each angle, above 20 km/h',
  hint: 'We work it out from your GPS speed and turns, not from a sensor on the bike. Take it as a reference: in short bends it can read about 15° low. Do not use it to measure your limit.',
  empty:
    'This ride does not have enough GPS above 20 km/h to estimate the lean angle.',
}
