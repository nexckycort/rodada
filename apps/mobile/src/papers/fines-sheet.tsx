import type { Fine } from '@rodada/contracts'
import { Text, View } from 'react-native'
import { Skeleton } from '../components/ui/skeleton'
import { font, space } from '../components/ui/tokens'
import { formatMoney } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { formatDay } from './legal-status'
import { useBikeFines } from './queries'

export function FinesSheet({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const { data, isPending, isError } = useBikeFines(bikeId)
  return (
    <>
      <Text style={styles.sheetTitle}>{strings.papers.finesTitle}</Text>
      {isPending ? (
        <View style={styles.list}>
          <Skeleton height={64} rounded='md' />
          <Skeleton height={64} rounded='md' />
        </View>
      ) : isError ? (
        <Text style={styles.hint}>{strings.papers.finesLoadError}</Text>
      ) : data.data.length === 0 ? (
        <Text style={styles.hint}>{strings.papers.finesEmpty}</Text>
      ) : (
        data.data.map((fine) => <FineRow key={fine.id} fine={fine} />)
      )}
    </>
  )
}

function FineRow({ fine }: { fine: Fine }) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View style={styles.fine}>
      <View style={styles.line}>
        <Text style={styles.date}>
          {fine.issuedOn != null
            ? formatDay(fine.issuedOn, locale)
            : strings.papers.statusNone}
        </Text>
        <Text
          style={[
            styles.amount,
            fine.overdue ? { color: colors.destructive } : null,
          ]}
        >
          {formatMoney({ amount: fine.amount, currency: 'COP' }, locale)}
        </Text>
      </View>
      <Text style={styles.hint}>
        {[
          fine.authority,
          fine.status,
          ...(fine.overdue ? [strings.papers.fineOverdue] : []),
        ]
          .filter((part) => part != null && part !== '')
          .join(' · ')}
      </Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  sheetTitle: { ...font.heading, color: colors.foreground },
  hint: { ...font.label, color: colors.mutedForeground },
  list: { gap: space.sm },
  fine: {
    gap: space.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: space.sm,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  date: { ...font.body, color: colors.foreground },
  amount: { ...font.body, color: colors.foreground },
}))
