import type { Bike } from '@rodada/core'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Section, SectionHeader } from '../components/ui/section'
import { StatGrid, StatTile } from '../components/ui/stat-tile'
import { font, space } from '../components/ui/tokens'
import { formatMoney } from '../i18n/format'
import { locale, region, strings } from '../i18n/strings'
import { useToday } from '../papers/use-today'
import { createStyles } from '../theme/use-theme'
import { PicoYPlacaCard } from '../vehicle/pico-y-placa-card'
import { AttentionList } from './attention-list'
import { consumptionText } from './consumption-text'
import { costsByMonth, garageCosts, mainCurrency } from './costs'
import { kmText } from './due-text'
import { fuelLog } from './fuel-log'
import { useRideCosts, useRideFuel } from './queries'
import type { Garage } from './records'

const ATTENTION_LIMIT = 5

export function OverviewTab({ bike, garage }: { bike: Bike; garage: Garage }) {
  const styles = useStyles()
  const { push } = useRouter()
  return (
    <>
      <Section>
        <SectionHeader title={strings.garage.next} />
        <AttentionList bike={bike} garage={garage} limit={ATTENTION_LIMIT} />
      </Section>
      <Card>
        <View style={styles.odometer}>
          <View style={styles.odometerText}>
            <Text style={styles.label}>{strings.garage.odometer}</Text>
            <Text style={styles.value}>{kmText(bike.odometerKm)}</Text>
          </View>
          <Button
            size='sm'
            variant='secondary'
            onPress={() =>
              push({
                pathname: '/garage/odometer',
                params: { bikeId: bike.id },
              })
            }
          >
            <ButtonText>{strings.garage.updateOdometer}</ButtonText>
          </Button>
        </View>
        <OverviewStats bike={bike} garage={garage} />
      </Card>
      {region === null || region === 'CO' ? (
        <PicoYPlacaCard bikeId={bike.id} plate={bike.plate} />
      ) : null}
    </>
  )
}

function OverviewStats({ bike, garage }: { bike: Bike; garage: Garage }) {
  const today = useToday()
  const rideCosts = useRideCosts(bike.id)
  const rideFuel = useRideFuel(bike.id)
  const costs = [...garageCosts(garage), ...(rideCosts.data ?? [])]
  const currency = mainCurrency(costs)
  const month = costsByMonth(
    costs.filter((cost) => cost.amount.currency === currency),
    today,
    1
  )[0]
  const log = fuelLog([...garage.fuel, ...(rideFuel.data ?? [])])
  return (
    <StatGrid>
      <StatTile
        label={strings.garage.consumption}
        value={consumptionText(log.kmPerLiter, bike)}
      />
      <StatTile
        label={strings.garage.thisMonth}
        value={
          currency === null || month === undefined
            ? strings.garage.noData
            : formatMoney({ amount: month.total, currency }, locale)
        }
      />
    </StatGrid>
  )
}

const useStyles = createStyles((colors) => ({
  odometer: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  odometerText: { flex: 1, gap: 2 },
  label: { ...font.label, color: colors.mutedForeground },
  value: { ...font.title, color: colors.foreground },
}))
