import { formatDuration } from '../i18n/format'
import { strings } from '../i18n/strings'
import type { RosterRow } from './roster'

const JUST_NOW_S = 45

export const riderStatusText = ({ status, seenS }: RosterRow) => {
  const text = strings.groups.status
  if (status.kind === 'hidden') return text.hidden
  if (status.kind === 'riding')
    return seenS < JUST_NOW_S ? text.riding : text.seen(formatDuration(seenS))
  const time = formatDuration(status.forS)
  return status.kind === 'stopped' ? text.stopped(time) : text.lost(time)
}
