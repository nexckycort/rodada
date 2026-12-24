import type { NavigationState } from '@rodada/core'
import { create } from 'zustand'
import type { RecalculationFailure } from './recalculation'

export type Recalculation = 'idle' | 'asking' | RecalculationFailure

export type Guidance = {
  readonly navigation: NavigationState | null
  readonly arrivesAt: number | null
  readonly recalculation: Recalculation
}

export const NO_GUIDANCE: Guidance = {
  navigation: null,
  arrivesAt: null,
  recalculation: 'idle',
}

export const useGuidance = create<Guidance>(() => NO_GUIDANCE)
