import type { PlannedRoute } from '@rodada/contracts'
import { routeLine, type RouteStep, shapeRoute } from '@rodada/core'
import type { NewRoute } from '../routes/route-row'
import type { PlanDraft } from './plan-draft'

export const toNewRoute = (
  planned: PlannedRoute,
  draft: Pick<PlanDraft, 'curves' | 'avoid'>,
  name: string
): NewRoute | null => {
  const shape = shapeRoute(
    planned.points.map(([lat, lon, alt]) => ({ lat, lon, alt })),
    0
  )
  return (
    shape && {
      ...shape,
      loose: false,
      name,
      source: 'plan',
      steps: toRouteSteps(planned),
      plan: {
        durationS: planned.durationS,
        bends: planned.curves.bends,
        unpavedM: planned.surface.unpavedM,
        unknownM: planned.surface.unknownM,
        tollM: planned.tollM,
        highwayM: planned.highwayM,
        curves: draft.curves,
        avoid: draft.avoid,
      },
    }
  )
}

export const toRouteSteps = (
  planned: Pick<PlannedRoute, 'points' | 'steps'>
): readonly RouteStep[] => {
  const line = routeLine(
    planned.points.map(([lat, lon]) => ({ lat, lon })),
    false
  )
  return planned.steps.map(({ point, ...step }) => ({
    ...step,
    alongM: line.alongM[point] ?? line.lengthM,
  }))
}
