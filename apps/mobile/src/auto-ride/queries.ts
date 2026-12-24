import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { rideKeys } from '../rides/queries'
import { readAccess, requestAccess } from './access'
import { lastEndedAlone } from './auto-end'
import { continueRide } from './continue-ride'
import type { Access, AccessStep } from './plan'

const autoRideKeys = {
  access: ['auto-ride', 'access'] as const,
  ended: ['auto-ride', 'ended'] as const,
}

export const useAccess = () => {
  const { data, refetch } = useQuery({
    queryKey: autoRideKeys.access,
    queryFn: readAccess,
  })
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refetch()
    })
    return () => subscription.remove()
  }, [refetch])
  return data
}

export const useRequestAccess = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { step: AccessStep; access: Access }) =>
      requestAccess(input.step, input.access),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: autoRideKeys.access }),
  })
}

export const useEndedAlone = () =>
  useQuery({
    queryKey: autoRideKeys.ended,
    queryFn: lastEndedAlone,
    staleTime: 0,
  })

export const useContinueRide = (rideId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => continueRide(rideId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: autoRideKeys.ended })
      await queryClient.invalidateQueries({ queryKey: rideKeys.all })
    },
  })
}
