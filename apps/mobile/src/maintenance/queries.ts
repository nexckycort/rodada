import type { MaintenanceRecord } from '@rodada/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteMaintenance,
  listMaintenance,
  saveMaintenance,
} from '../storage/maintenance'

const maintenanceKey = ['maintenance'] as const

export const useMaintenance = (bikeId: string) =>
  useQuery({
    queryKey: [...maintenanceKey, bikeId],
    queryFn: () => listMaintenance(bikeId),
  })

const useInvalidateMaintenance = () => {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: maintenanceKey })
}

export const useSaveMaintenance = () => {
  const invalidate = useInvalidateMaintenance()
  return useMutation({
    mutationFn: (record: MaintenanceRecord) => saveMaintenance(record),
    onSuccess: invalidate,
  })
}

export const useDeleteMaintenance = () => {
  const invalidate = useInvalidateMaintenance()
  return useMutation({
    mutationFn: (id: string) => deleteMaintenance(id),
    onSuccess: invalidate,
  })
}
