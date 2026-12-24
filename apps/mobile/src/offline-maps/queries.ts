import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteArea, downloadHere, listAreas, resumeArea } from './packs'

const areasKey = ['offline-maps'] as const

const PROGRESS_EVERY_MS = 1000

export const useMapAreas = () =>
  useQuery({
    queryKey: areasKey,
    queryFn: listAreas,
    refetchInterval: (query) =>
      query.state.data?.some((area) => area.status === 'downloading')
        ? PROGRESS_EVERY_MS
        : false,
  })

const useAreaMutation = <Input>(
  mutationFn: (input: Input) => Promise<void>
) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: areasKey }),
  })
}

export const useDownloadHere = () => useAreaMutation<void>(downloadHere)

export const useResumeArea = () => useAreaMutation(resumeArea)

export const useDeleteArea = () => useAreaMutation(deleteArea)
