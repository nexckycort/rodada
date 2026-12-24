import { GroupRoster } from './group-roster'
import { useGroup } from './group-store'
import { NoGroup } from './no-group'

export function GroupScreen() {
  const membership = useGroup((state) => state.membership)
  return membership?.exit === null ? (
    <GroupRoster group={membership} />
  ) : (
    <NoGroup />
  )
}
