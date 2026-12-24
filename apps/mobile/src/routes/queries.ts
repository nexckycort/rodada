import { cropSamples, dropStaleStart, shapeFromRide } from '@rodada/core'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { rideTitle } from '../rides/ride-title'
import {
  deleteRoute,
  getRoute,
  listRoutes,
  renameRoute,
  saveRoute,
} from '../storage/planned-routes'
import type { RideDetail } from '../storage/rides'
import { startFollowing, stopFollowing, useFollow } from './follow-store'
import { importRoutes } from './import-routes'

export const routeKeys = {
  all: ['planned-routes'] as const,
  list: ['planned-routes', 'list'] as const,
  detail: (id: string) => ['planned-routes', 'detail', id] as const,
}

export const useRoutes = () =>
  useQuery({ queryKey: routeKeys.list, queryFn: listRoutes })

export const useRoute = (id: string) =>
  useQuery({ queryKey: routeKeys.detail(id), queryFn: () => getRoute(id) })

export const useRouteMutation = <Input, Output>(
  mutationFn: (input: Input) => Promise<Output>
) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: routeKeys.all }),
  })
}

export const useImportRoutes = () =>
  useRouteMutation<void, ImportedRoutes>(importRoutes)

type ImportedRoutes = Awaited<ReturnType<typeof importRoutes>>

export const useSaveRideAsRoute = () =>
  useRouteMutation(async (ride: RideDetail) => {
    const recorded = dropStaleStart(ride.samples)
    const shape = shapeFromRide(
      ride.crop ? cropSamples(recorded, ride.crop) : recorded
    )
    return (
      shape && saveRoute({ ...shape, name: rideTitle(ride), source: 'ride' })
    )
  })

export const useSaveRoute = () => useRouteMutation(saveRoute)

export const useRenameRoute = (id: string) =>
  useRouteMutation((name: string) => renameRoute(id, name))

export const useDeleteRoute = (id: string) =>
  useRouteMutation<void, void>(async () => {
    if (useFollow.getState().session?.route.id === id) await stopFollowing()
    await deleteRoute(id)
  })

export const useFollowRoute = () => useMutation({ mutationFn: startFollowing })
