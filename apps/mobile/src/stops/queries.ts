import { useMutation, useQueryClient } from '@tanstack/react-query'
import { rideKeys } from '../rides/queries'
import {
  addStopPhoto,
  removeStopPhoto,
  type StopPatch,
  updateStop,
} from '../storage/stops'

const useInvalidateRide = () => {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: rideKeys.all })
}

export const useUpdateStop = (stopId: string) => {
  const invalidate = useInvalidateRide()
  return useMutation({
    mutationFn: (patch: StopPatch) => updateStop(stopId, patch),
    onSuccess: invalidate,
  })
}

export const useAddStopPhoto = (stopId: string) => {
  const invalidate = useInvalidateRide()
  return useMutation({
    mutationFn: (sourceUri: string) => addStopPhoto(stopId, sourceUri),
    onSuccess: invalidate,
  })
}

export const useRemoveStopPhoto = () => {
  const invalidate = useInvalidateRide()
  return useMutation({
    mutationFn: (photoId: string) => removeStopPhoto(photoId),
    onSuccess: invalidate,
  })
}
