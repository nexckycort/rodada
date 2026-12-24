import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { Skeleton } from '../components/ui/skeleton'
import { font, space } from '../components/ui/tokens'
import { locale, strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import type { pendingCounts } from './plan'
import { usePendingSync } from './queries'
import { requestSync } from './scheduler'
import { useSyncStatus } from './status'

const dateTimeFormat = new Intl.DateTimeFormat(locale, {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

const ITEMS = ['rides', 'photos', 'garage', 'bikes'] as const

const pendingText = (pending: ReturnType<typeof pendingCounts>) =>
  ITEMS.filter((item) => pending[item] > 0)
    .map((item) => strings.account.sync.items[item](pending[item]))
    .join(' · ') || strings.account.sync.nothingPending

export function SyncCard() {
  const styles = useStyles()
  const phase = useSyncStatus((state) => state.phase)
  const lastSyncedAt = useSyncStatus((state) => state.lastSyncedAt)
  const pending = usePendingSync()
  const syncing = phase === 'syncing'
  return (
    <Card>
      <CardTitle>{strings.account.sync.title}</CardTitle>
      <Text style={styles.status}>{strings.account.sync.status[phase]}</Text>
      <Row label={strings.account.sync.pending}>
        {pending.data ? (
          <Text style={styles.value}>{pendingText(pending.data)}</Text>
        ) : (
          <Skeleton width={120} height={18} />
        )}
      </Row>
      <Row label={strings.account.sync.lastSync}>
        <Text style={styles.value}>
          {lastSyncedAt === null
            ? strings.account.sync.never
            : dateTimeFormat.format(lastSyncedAt)}
        </Text>
      </Row>
      <Button variant='secondary' disabled={syncing} onPress={requestSync}>
        {syncing ? <ButtonSpinner /> : null}
        <ButtonText>{strings.account.sync.syncNow}</ButtonText>
      </Button>
    </Card>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  const styles = useStyles()
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  status: { ...font.body, color: colors.mutedForeground },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  label: { ...font.body, color: colors.foreground },
  value: {
    ...font.label,
    color: colors.mutedForeground,
    flexShrink: 1,
    textAlign: 'right',
  },
}))
