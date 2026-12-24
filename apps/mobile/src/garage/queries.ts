import type { GarageData } from '@rodada/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { bikeKeys } from '../bike/queries'
import { setOdometer } from '../storage/bikes'
import {
  deleteGarageEntry,
  listGarage,
  saveGarageEntry,
} from '../storage/garage'
import { loadRideCosts, loadRideFuel } from '../storage/ride-costs'
import { groupGarage } from './records'

export const garageKeys = {
  all: ['garage'] as const,
  bike: (bikeId: string) => ['garage', bikeId] as const,
  rideFuel: (bikeId: string) => ['rides', 'fuel', bikeId] as const,
  rideCosts: (bikeId: string) => ['rides', 'costs', bikeId] as const,
}

export const useGarage = (bikeId: string) =>
  useQuery({
    queryKey: garageKeys.bike(bikeId),
    queryFn: () => listGarage(bikeId),
    select: groupGarage,
  })

export const useRideCosts = (bikeId: string) =>
  useQuery({
    queryKey: garageKeys.rideCosts(bikeId),
    queryFn: () => loadRideCosts(bikeId),
  })

export const useRideFuel = (bikeId: string) =>
  useQuery({
    queryKey: garageKeys.rideFuel(bikeId),
    queryFn: () => loadRideFuel(bikeId),
  })

const useInvalidateGarage = () => {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: garageKeys.all }),
      queryClient.invalidateQueries({ queryKey: bikeKeys.all }),
    ])
}

export const useSaveEntry = () => {
  const invalidate = useInvalidateGarage()
  return useMutation({
    mutationFn: (entry: {
      readonly id: string
      readonly bikeId: string
      readonly data: GarageData
    }) => saveGarageEntry(entry),
    onSuccess: invalidate,
  })
}

export const useDeleteEntry = () => {
  const invalidate = useInvalidateGarage()
  return useMutation({
    mutationFn: (id: string) => deleteGarageEntry(id),
    onSuccess: invalidate,
  })
}

export const useSetOdometer = () => {
  const invalidate = useInvalidateGarage()
  return useMutation({
    mutationFn: (input: {
      readonly bikeId: string
      readonly odometerKm: number
    }) => setOdometer(input.bikeId, input.odometerKm),
    onSuccess: invalidate,
  })
}
