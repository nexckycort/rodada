import type { Bike } from '@rodada/core'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteBike,
  getActiveBike,
  listBikes,
  saveBike,
  setActiveBike,
} from '../storage/bikes'

export const bikeKeys = {
  all: ['bikes'] as const,
  list: ['bikes', 'list'] as const,
  active: ['bikes', 'active'] as const,
}

export const useBikes = () =>
  useQuery({ queryKey: bikeKeys.list, queryFn: listBikes })

export const useActiveBike = () =>
  useQuery({ queryKey: bikeKeys.active, queryFn: getActiveBike })

const useInvalidateBikes = () => {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: bikeKeys.all })
}

export const useSaveBike = () => {
  const invalidate = useInvalidateBikes()
  return useMutation({
    mutationFn: (bike: Bike) => saveBike(bike),
    onSuccess: invalidate,
  })
}

export const useSetActiveBike = () => {
  const invalidate = useInvalidateBikes()
  return useMutation({
    mutationFn: (id: string) => setActiveBike(id),
    onSuccess: invalidate,
  })
}

export const useDeleteBike = () => {
  const invalidate = useInvalidateBikes()
  return useMutation({
    mutationFn: (id: string) => deleteBike(id),
    onSuccess: invalidate,
  })
}
