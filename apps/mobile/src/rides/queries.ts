import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteRide,
  getRide,
  getTotals,
  listRides,
  renameRide,
  setRideCrop,
} from '../storage/rides'
import type { TotalsRange } from '../storage/totals-range'

export const rideKeys = {
  all: ['rides'] as const,
  list: ['rides', 'list'] as const,
  detail: (id: string) => ['rides', 'detail', id] as const,
  totals: (range: TotalsRange) => ['rides', 'totals', range] as const,
}

export const useRides = () =>
  useQuery({ queryKey: rideKeys.list, queryFn: listRides })

export const useRide = (id: string) =>
  useQuery({ queryKey: rideKeys.detail(id), queryFn: () => getRide(id) })

export const useTotals = (range: TotalsRange) =>
  useQuery({
    queryKey: rideKeys.totals(range),
    queryFn: () => getTotals(range),
  })

const useInvalidateRides = () => {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: rideKeys.all })
}

export const useRenameRide = (id: string) => {
  const invalidate = useInvalidateRides()
  return useMutation({
    mutationFn: (title: string) => renameRide(id, title),
    onSuccess: invalidate,
  })
}

export const useDeleteRide = (id: string) => {
  const invalidate = useInvalidateRides()
  return useMutation({
    mutationFn: () => deleteRide(id),
    onSuccess: invalidate,
  })
}

export const useSetRideCrop = (id: string) => {
  const invalidate = useInvalidateRides()
  return useMutation({
    mutationFn: (crop: Parameters<typeof setRideCrop>[1]) =>
      setRideCrop(id, crop),
    onSuccess: invalidate,
  })
}
