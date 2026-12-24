import { useQuery } from '@tanstack/react-query'
import type { RideDetail } from '../storage/rides'
import { rideReplay } from './ride-replay'

const PAINT_FIRST_MS = 50

export const useReplay = (ride: RideDetail, hidden: boolean) =>
  useQuery({
    queryKey: ['replay', ride.id, ride.updatedAt, hidden],
    queryFn: async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, PAINT_FIRST_MS)
      })
      return rideReplay(ride, hidden)
    },
    staleTime: Infinity,
    structuralSharing: false,
    gcTime: 60_000,
  })
