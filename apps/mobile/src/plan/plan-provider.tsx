import type { PlannedRoute } from '@rodada/contracts'
import type { LatLon } from '@rodada/core'
import { useMutation, useQuery } from '@tanstack/react-query'
import { createContext, type ReactNode, use, useState } from 'react'
import { language } from '../i18n/strings'
import { api } from '../lib/api'
import { currentPosition } from '../map/current-position'
import { type Bounds, boundsAround } from '../map/geo'
import { requestLocation } from '../permissions/system'
import { EMPTY_DRAFT, type PlanDraft, planInput } from './plan-draft'

type Plan = {
  readonly draft: PlanDraft
  readonly here: LatLon | null
  readonly locating: boolean
  readonly route: PlannedRoute | null
  readonly focus: Bounds | null
  readonly error: unknown
  readonly planning: boolean
  readonly ready: boolean
  readonly change: (next: PlanDraft) => void
  readonly lookAt: (points: readonly LatLon[]) => void
  readonly locate: () => void
  readonly submit: (draft: PlanDraft) => void
}

const FOCUS_MARGIN_DEG = 0.01

const PlanContext = createContext<Plan | null>(null)

export const usePlan = () => {
  const plan = use(PlanContext)
  if (plan === null) throw new Error('usePlan needs a PlanProvider')
  return plan
}

export function PlanProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [lookedAt, setLookedAt] = useState<readonly LatLon[] | null>(null)
  const {
    data: position,
    isFetching: locating,
    refetch,
  } = useQuery({
    queryKey: ['plan', 'here'],
    queryFn: locateRider,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  })
  const { mutate, reset, data, error, isPending } = useMutation({
    mutationFn: requestRoute,
    onSuccess: (route) =>
      setLookedAt(route.points.map(([lat, lon]) => ({ lat, lon }))),
  })
  const here = position ?? null
  const origin = draft.origin ?? here
  return (
    <PlanContext
      value={{
        draft,
        here,
        locating,
        route: data ?? null,
        focus: boundsAround(
          lookedAt ?? (origin ? [origin] : []),
          FOCUS_MARGIN_DEG
        ),
        error,
        planning: isPending,
        ready: planInput(draft, here, language) !== null,
        change: (next) => {
          reset()
          setDraft(next)
        },
        lookAt: setLookedAt,
        locate: () => void refetch(),
        submit: (next) => {
          const input = planInput(next, here, language)
          setDraft(next)
          if (input) mutate(input)
        },
      }}
    >
      {children}
    </PlanContext>
  )
}

const requestRoute = (input: NonNullable<ReturnType<typeof planInput>>) =>
  api.routing.plan.request({ payload: input })

const locateRider = async () => {
  if (!(await requestLocation()).granted) return null
  return currentPosition().catch(() => null)
}
