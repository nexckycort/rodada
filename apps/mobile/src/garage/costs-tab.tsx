import type { Bike } from '@rodada/core'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ListGroup, ListRow, RowValue } from '../components/ui/list-row'
import { Section, SectionHeader } from '../components/ui/section'
import { Skeleton } from '../components/ui/skeleton'
import { font, radius, space } from '../components/ui/tokens'
import { formatMoney } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { formatDay } from '../papers/legal-status'
import { useToday } from '../papers/use-today'
import { createStyles } from '../theme/use-theme'
import {
  type Cost,
  type CostMonth,
  costsByCategory,
  costsByMonth,
  garageCosts,
  mainCurrency,
} from './costs'
import { isoDay } from './days'
import { costIcon } from './icons'
import { categoryLabel } from './labels'
import { useRideCosts } from './queries'
import type { Garage } from './records'
import { useShowMore } from './show-more'

const MONTHS = 6

const monthFormat = new Intl.DateTimeFormat(locale, { month: 'short' })

export function CostsTab({ bike, garage }: { bike: Bike; garage: Garage }) {
  const styles = useStyles()
  const { push } = useRouter()
  const rideCosts = useRideCosts(bike.id)
  if (rideCosts.isPending) return <Skeleton height={220} rounded='lg' />
  const all = [...garageCosts(garage), ...(rideCosts.data ?? [])].sort(
    (a, b) => b.at - a.at
  )
  const currency = mainCurrency(all)
  return (
    <>
      <Button
        onPress={() =>
          push({ pathname: '/garage/expense', params: { bikeId: bike.id } })
        }
      >
        <ButtonIcon name={{ ios: 'plus', android: 'add', web: 'add' }} />
        <ButtonText>{strings.garage.costs.add}</ButtonText>
      </Button>
      {currency === null ? (
        <Card>
          <Text style={styles.hint}>{strings.garage.costs.empty}</Text>
        </Card>
      ) : (
        <CostSummary
          costs={all.filter((entry) => entry.amount.currency === currency)}
          currency={currency}
        />
      )}
      {all.length === 0 ? null : <CostList bikeId={bike.id} costs={all} />}
    </>
  )
}

function CostSummary({
  costs,
  currency,
}: {
  costs: readonly Cost[]
  currency: string
}) {
  const styles = useStyles()
  const today = useToday()
  const months = costsByMonth(costs, today, MONTHS)
  const start = new Date(today.getFullYear(), today.getMonth() - MONTHS + 1, 1)
  const categories = costsByCategory(
    costs.filter((entry) => entry.at >= start.getTime())
  )
  const sum = months.reduce((total, month) => total + month.total, 0)
  return (
    <Card>
      <CardTitle>{strings.garage.costs.sixMonths}</CardTitle>
      <Text style={styles.total}>
        {formatMoney({ amount: sum, currency }, locale)}
      </Text>
      <MonthBars months={months} currency={currency} />
      {categories.map((entry) => (
        <View key={entry.category} style={styles.share}>
          <View style={styles.shareLine}>
            <Text style={styles.shareLabel}>
              {categoryLabel(entry.category)}
            </Text>
            <Text style={styles.shareValue}>
              {formatMoney({ amount: entry.total, currency }, locale)}
            </Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${sum > 0 ? Math.round((entry.total / sum) * 100) : 0}%`,
                },
              ]}
            />
          </View>
        </View>
      ))}
    </Card>
  )
}

function MonthBars({
  months,
  currency,
}: {
  months: readonly CostMonth[]
  currency: string
}) {
  const styles = useStyles()
  const highest = Math.max(1, ...months.map((month) => month.total))
  return (
    <View style={styles.bars}>
      {months.map((month) => {
        const label = monthFormat.format(new Date(month.year, month.month, 1))
        return (
          <View
            key={`${month.year}-${month.month}`}
            accessible
            accessibilityLabel={`${label}: ${formatMoney({ amount: month.total, currency }, locale)}`}
            style={styles.barColumn}
          >
            <View style={styles.barSpace}>
              <View
                style={[
                  styles.bar,
                  { height: `${Math.max(2, (month.total / highest) * 100)}%` },
                ]}
              />
            </View>
            <Text style={styles.barLabel}>{label}</Text>
          </View>
        )
      })}
    </View>
  )
}

const FORMS = {
  fuel: '/garage/fuel',
  service: '/garage/service',
  document: '/garage/document',
} as const

const formOf = (category: Cost['category']) =>
  category === 'fuel' || category === 'service' || category === 'document'
    ? FORMS[category]
    : '/garage/expense'

function CostList({
  bikeId,
  costs,
}: {
  bikeId: string
  costs: readonly Cost[]
}) {
  const { push } = useRouter()
  const { visible, more } = useShowMore(costs)
  return (
    <Section>
      <SectionHeader title={strings.garage.costs.recent} />
      <ListGroup>
        {visible.map((entry) => (
          <ListRow
            key={entry.id}
            icon={costIcon(entry.category)}
            title={categoryLabel(entry.category)}
            meta={formatDay(isoDay(new Date(entry.at)), locale)}
            {...(entry.id.includes(':')
              ? {}
              : {
                  onPress: () =>
                    push({
                      pathname: formOf(entry.category),
                      params: { bikeId, id: entry.id },
                    }),
                })}
          >
            <RowValue>{formatMoney(entry.amount, locale)}</RowValue>
          </ListRow>
        ))}
      </ListGroup>
      {more}
    </Section>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, color: colors.mutedForeground },
  total: { ...font.display, color: colors.foreground },
  bars: { flexDirection: 'row', gap: space.sm, height: 132 },
  barColumn: { flex: 1, alignItems: 'center', gap: space.xs },
  barSpace: { flex: 1, alignSelf: 'stretch', justifyContent: 'flex-end' },
  bar: {
    borderRadius: radius.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.primary,
  },
  barLabel: { ...font.label, fontSize: 12, color: colors.mutedForeground },
  share: { gap: space.xs },
  shareLine: { flexDirection: 'row', justifyContent: 'space-between' },
  shareLabel: { ...font.label, fontSize: 14, color: colors.foreground },
  shareValue: { ...font.label, fontSize: 14, color: colors.mutedForeground },
  track: {
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.muted,
    overflow: 'hidden',
  },
  fill: {
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
}))
