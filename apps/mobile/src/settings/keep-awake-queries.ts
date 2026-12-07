import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  keepScreenOnPreference,
  saveKeepScreenOnPreference,
} from '../recording/keep-awake'

const KEY = ['preferences', 'keep-screen-on'] as const

export const useKeepScreenOn = () =>
  useQuery({ queryKey: KEY, queryFn: keepScreenOnPreference })

export const useSaveKeepScreenOn = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (enabled: boolean) => saveKeepScreenOnPreference(enabled),
    onMutate: (enabled) => queryClient.setQueryData(KEY, enabled),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  })
}
