import { useRouter } from 'expo-router'
import { ListRow } from '../components/ui/list-row'
import { locale, strings } from '../i18n/strings'
import { daysUntil, documentStatus, formatDay } from '../papers/legal-status'
import { useToday } from '../papers/use-today'
import { spanText } from './due-text'
import { documentIcon } from './icons'
import { documentLabel } from './labels'
import type { Document } from './records'
import { type BadgeTone, StatusBadge } from './status-badge'

const TONES = {
  valid: 'ok',
  expiring: 'warning',
  expired: 'expired',
} as const satisfies Record<string, BadgeTone>

export function DocumentRow({
  bikeId,
  document,
}: {
  bikeId: string
  document: Document
}) {
  const { push } = useRouter()
  const today = useToday()
  const { kind, name, expiresOn } = document.data
  const status = documentStatus(expiresOn, today) ?? 'valid'
  const days = daysUntil(expiresOn, today)
  const renewing = status !== 'valid'
  return (
    <ListRow
      icon={documentIcon(kind)}
      title={documentLabel(kind, name)}
      meta={`${status === 'expired' ? strings.garage.documents.expired : strings.garage.documents.expires} ${formatDay(expiresOn, locale)}${renewing ? ` · ${strings.garage.documents.renew}` : ''}`}
      onPress={() =>
        push({
          pathname: '/garage/document',
          params: renewing ? { bikeId, kind } : { bikeId, id: document.id },
        })
      }
    >
      <StatusBadge
        tone={TONES[status]}
        label={days === 0 ? strings.garage.today : spanText(days)}
      />
    </ListRow>
  )
}
