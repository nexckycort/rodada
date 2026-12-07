import { useQuery } from '@tanstack/react-query'
import { loadBacklog } from './engine'
import { pendingCounts } from './plan'

export const pendingKey = ['sync', 'pending'] as const

export const usePendingSync = () =>
  useQuery({
    queryKey: pendingKey,
    queryFn: async () => pendingCounts(await loadBacklog()),
  })
