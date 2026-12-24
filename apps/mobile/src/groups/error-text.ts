import { Predicate } from 'effect'
import { strings } from '../i18n/strings'
import { classifyError } from '../sync/errors'

export const groupErrorText = (error: unknown) => {
  const text = strings.groups.errors
  if (Predicate.isTagged(error, 'RideGroupFull')) return text.full
  if (Predicate.isTagged(error, 'TooManyCodeAttempts')) return text.attempts
  const kind = classifyError(error)
  if (kind === 'missing') return text.notFound
  return kind === 'offline' ? text.offline : text.unknown
}
