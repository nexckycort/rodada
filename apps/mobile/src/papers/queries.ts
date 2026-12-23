import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

export const useBikeDocuments = (bikeId: string) =>
  useQuery(api.documents.get.queryOptions({ params: { id: bikeId } }))

export const useBikeFinesSummary = (bikeId: string) =>
  useQuery(api.fines.summary.queryOptions({ params: { id: bikeId } }))

export const useBikeFines = (bikeId: string) =>
  useQuery(
    api.fines.list.queryOptions({
      params: { id: bikeId },
      query: { limit: 20 },
    })
  )

const useInvalidatePapers = () => {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['api', 'documents'] })
    void queryClient.invalidateQueries({ queryKey: ['api', 'fines'] })
  }
}

export const useRefreshDocuments = () => {
  const invalidate = useInvalidatePapers()
  return useMutation({
    ...api.documents.refresh.mutationOptions(),
    onSuccess: invalidate,
  })
}

export const useRefreshFines = () => {
  const invalidate = useInvalidatePapers()
  return useMutation({
    ...api.fines.refresh.mutationOptions(),
    onSuccess: invalidate,
  })
}
