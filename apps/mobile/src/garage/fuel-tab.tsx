import { type Bike, fromLiters, toLiters } from '@rodada/core'
import { useRouter } from 'expo-router'
import { Text } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ListGroup, ListRow, RowValue } from '../components/ui/list-row'
import { Section, SectionHeader } from '../components/ui/section'
import { StatGrid, StatTile } from '../components/ui/stat-tile'
import { font } from '../components/ui/tokens'
import { formatMoney, formatNumber } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { formatDay } from '../papers/legal-status'
import { createStyles } from '../theme/use-theme'
import { isoDay } from './days'
import { kmText } from './due-text'
import { fuelLog } from './fuel-log'
import { FUEL_ICON } from './icons'
import { useRideFuel } from './queries'
import type { Garage } from './records'
import { useShowMore } from './show-more'

export const consumptionText = (kmPerLiter: number | null, bike: Bike) =>
  kmPerLiter === null
    ? strings.garage.noData
    : `${formatNumber(kmPerLiter * toLiters(1, bike.fuelUnit), locale, 1)} km/${bike.fuelUnit === 'gallon' ? 'gal' : 'L'}`

export function FuelTab({ bike, garage }: { bike: Bike; garage: Garage }) {
  const styles = useStyles()
  const { push } = useRouter()
  const rideFuel = useRideFuel(bike.id)
  const own = new Set(garage.fuel.map((fill) => fill.id))
  const log = fuelLog([...garage.fuel, ...(rideFuel.data ?? [])])
  const { visible, more } = useShowMore(log.steps)
  return (
    <>
      <Button
        onPress={() =>
          push({ pathname: '/garage/fuel', params: { bikeId: bike.id } })
        }
      >
        <ButtonIcon name={FUEL_ICON} />
        <ButtonText>{strings.garage.fuel.add}</ButtonText>
      </Button>
      <Card>
        <StatGrid>
          <StatTile
            label={strings.garage.fuel.average}
            value={consumptionText(log.kmPerLiter, bike)}
          />
          <StatTile
            label={strings.garage.costPerKm}
            value={
              log.costPerKm === null
                ? strings.garage.noData
                : formatMoney(log.costPerKm, locale)
            }
          />
        </StatGrid>
        {log.kmPerLiter === null ? (
          <Text style={styles.hint}>
            {log.steps.length === 0
              ? strings.garage.fuel.empty
              : strings.garage.fuel.needsMore}
          </Text>
        ) : null}
      </Card>
      {log.steps.length === 0 ? null : (
        <Section>
          <SectionHeader title={strings.garage.fuel.log} />
          <ListGroup>
            {visible.map(({ fill, kmPerLiter }) => (
              <ListRow
                key={fill.id}
                icon={FUEL_ICON}
                title={`${formatNumber(fromLiters(fill.data.liters, bike.fuelUnit), locale, 2)} ${bike.fuelUnit === 'gallon' ? 'gal' : 'L'}${kmPerLiter === null ? '' : ` · ${consumptionText(kmPerLiter, bike)}`}`}
                meta={[
                  formatDay(isoDay(new Date(fill.data.filledAt)), locale),
                  fill.data.odometerKm === null
                    ? null
                    : kmText(fill.data.odometerKm),
                  fill.data.fullTank ? null : strings.garage.fuel.partial,
                  fill.data.station,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                {...(own.has(fill.id)
                  ? {
                      onPress: () =>
                        push({
                          pathname: '/garage/fuel',
                          params: { bikeId: bike.id, id: fill.id },
                        }),
                    }
                  : {})}
              >
                {fill.data.total ? (
                  <RowValue>{formatMoney(fill.data.total, locale)}</RowValue>
                ) : null}
              </ListRow>
            ))}
          </ListGroup>
          {more}
        </Section>
      )}
    </>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, color: colors.mutedForeground },
}))
