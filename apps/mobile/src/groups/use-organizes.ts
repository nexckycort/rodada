import { useGroup } from './group-store'

export const useOrganizes = () =>
  useGroup((state) =>
    state.members.some(
      (member) => member.organizer && member.id === state.membership?.me
    )
  )
