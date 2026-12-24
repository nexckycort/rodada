import type { GuideCue, NavigationState, RouteStep } from '@rodada/core'
import type { Strings } from '@rodada/i18n'
import { distanceValue, formatNumber, type UnitSystem } from '../i18n/format'

const FT_PER_M = 3.28084

type Texts = Strings['guidance']

export const maneuverText = (
  step: Pick<RouteStep, 'kind' | 'exit'>,
  texts: Texts
) =>
  step.kind === 'roundabout' && step.exit !== null
    ? texts.roundaboutExit(step.exit)
    : texts.maneuvers[step.kind]

export const cueText = (
  cue: GuideCue,
  distance: (meters: number) => string,
  texts: Texts
) => {
  if (cue.type !== 'maneuver') return texts[cue.type]
  const action = [
    whereTo(cue.maneuver, texts),
    ...(cue.followedBy === null
      ? []
      : [texts.followedBy(lowerFirst(maneuverText(cue.followedBy, texts)))]),
  ].join(', ')
  return cue.stage === 'now'
    ? action
    : texts.after(distance(cue.maneuver.distanceM), lowerFirst(action))
}

export const spokenDistance = (
  meters: number,
  locale: string,
  units: UnitSystem,
  texts: Texts['spoken']
) => {
  const short = units === 'imperial' ? meters * FT_PER_M : meters
  if (short < 975) {
    const step = short < 95 ? 10 : 50
    const rounded = formatNumber(
      Math.max(step, Math.round(short / step) * step),
      locale
    )
    return units === 'imperial' ? texts.feet(rounded) : texts.meters(rounded)
  }
  const tenths = Math.round(distanceValue(meters, units) * 10)
  if (tenths === 10) return units === 'imperial' ? texts.mile : texts.kilometer
  const value = formatNumber(tenths / 10, locale, tenths % 10 === 0 ? 0 : 1)
  return units === 'imperial' ? texts.miles(value) : texts.kilometers(value)
}

export const wayBackText = (
  back: NonNullable<NavigationState['back']>,
  distance: (meters: number) => string,
  strings: Pick<Strings, 'guidance' | 'routes'>
) =>
  strings.guidance.back(
    distance(back.distanceM),
    back.turn === null
      ? strings.guidance.towards(
          strings.routes.directions[Math.round(back.bearing / 45) % 8] ?? ''
        )
      : (strings.guidance.sides[Math.round(back.turn / 90) % 4] ?? '')
  )

const whereTo = (step: RouteStep, texts: Texts) => {
  const action = maneuverText(step, texts)
  if (step.kind === 'via' || step.kind === 'arrive') return action
  if (step.toward !== null) return texts.toward(action, step.toward)
  return step.street === null ? action : texts.onto(action, step.street)
}

const lowerFirst = (text: string) =>
  text.slice(0, 1).toLowerCase() + text.slice(1)
