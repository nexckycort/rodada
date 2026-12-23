import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

export const useMaintenance = (bikeId: string) =>
  useQuery(
    api.maintenance.list.queryOptions({
      params: { bikeId },
      query: { limit: 50 },
    })
  )

const useInvalidateMaintenance = () => {
  const queryClient = useQueryClient()
  return () =>
    void queryClient.invalidateQueries({ queryKey: ['api', 'maintenance'] })
}

export const useSaveMaintenance = () => {
  const invalidate = useInvalidateMaintenance()
  return useMutation({
    ...api.maintenance.upsert.mutationOptions(),
    onSuccess: invalidate,
  })
}

export const useDeleteMaintenance = () => {
  const invalidate = useInvalidateMaintenance()
  return useMutation({
    ...api.maintenance.remove.mutationOptions(),
    onSuccess: invalidate,
  })
}
