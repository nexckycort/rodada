import { estimateFuel, fromLiters } from '@rodada/core'
import { router } from 'expo-router'
import { Text } from 'react-native'
import { useActiveBike, useBikes } from '../../bike/queries'
import { Button, ButtonText } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { StatGrid, StatTile } from '../../components/ui/stat-tile'
import { font } from '../../components/ui/tokens'
import { formatNumber } from '../../i18n/format'
import { locale, strings } from '../../i18n/strings'
import { useFormat } from '../../settings/use-format'
import { createStyles } from '../../theme/use-theme'

export function FuelCard({
  distanceM,
  bikeId,
}: {
  distanceM: number
  bikeId: string | null
}) {
  const styles = useStyles()
  const format = useFormat()
  const bikes = useBikes()
  const active = useActiveBike()
  if (bikes.isPending || active.isPending) return null
  const bike =
    bikes.data?.find((candidate) => candidate.id === bikeId) ?? active.data
  const estimate = bike ? estimateFuel(distanceM, bike) : null
  if (!bike || !estimate)
    return (
      <Card>
        <Text style={styles.hint}>{strings.rides.summary.noBike}</Text>
        <Button
          variant='secondary'
          onPress={() =>
            router.push({
              pathname: '/bike/[id]',
              params: { id: bike?.id ?? 'new' },
            })
          }
        >
          <ButtonText>
            {bike ? strings.bike.edit : strings.rides.summary.addBike}
          </ButtonText>
        </Button>
      </Card>
    )
  return (
    <Card>
      <StatGrid>
        <StatTile
          label={`${strings.rides.summary.fuel} · ${bike.name}`}
          value={`${formatNumber(fromLiters(estimate.liters, bike.fuelUnit), locale, 2)} ${bike.fuelUnit === 'gallon' ? 'gal' : 'L'}`}
        />
        {estimate.cost ? (
          <StatTile
            label={strings.rides.summary.fuelCost}
            value={format.money(estimate.cost)}
          />
        ) : null}
      </StatGrid>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.body, color: colors.mutedForeground },
}))
