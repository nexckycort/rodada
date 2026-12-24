import { useRouter } from 'expo-router'
import { Text } from 'react-native'
import { useActiveBike } from '../bike/queries'
import { Button, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { PermissionCard } from '../reminders/reminders-screen'
import { createStyles } from '../theme/use-theme'
import { CityDetail } from './city-detail'
import { CityPicker } from './city-picker'
import { ReminderSwitches } from './reminder-switches'
import { useChosenCities } from './use-chosen-cities'

export function PicoYPlacaScreen() {
  const styles = useStyles()
  const cities = useChosenCities()
  return (
    <ScrollScreen edges='bottom'>
      <CityPicker />
      {cities.length > 0 ? (
        <>
          <ChosenCities />
          <ReminderSwitches />
          <PermissionCard />
        </>
      ) : null}
      <Text style={styles.hint}>{strings.picoYPlaca.disclaimer}</Text>
    </ScrollScreen>
  )
}

function ChosenCities() {
  const styles = useStyles()
  const { data, isPending, isError, refetch } = useActiveBike()
  const cities = useChosenCities()
  if (isPending)
    return cities.map((city) => (
      <Skeleton key={city.id} height={320} rounded='lg' />
    ))
  if (isError)
    return (
      <Card>
        <Text style={styles.body}>{strings.common.loadError}</Text>
        <Button variant='secondary' onPress={() => void refetch()}>
          <ButtonText>{strings.common.retry}</ButtonText>
        </Button>
      </Card>
    )
  const plate = data?.plate ?? null
  return (
    <>
      {plate === null ? <PlatePrompt bikeId={data?.id ?? 'new'} /> : null}
      {cities.map((city) => (
        <CityDetail key={city.id} city={city} plate={plate} />
      ))}
    </>
  )
}

function PlatePrompt({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const { push } = useRouter()
  return (
    <Card>
      <Text style={styles.body}>{strings.picoYPlaca.noPlate}</Text>
      <Button
        onPress={() => push({ pathname: '/bike/[id]', params: { id: bikeId } })}
      >
        <ButtonText>
          {bikeId === 'new'
            ? strings.picoYPlaca.addBike
            : strings.picoYPlaca.addPlate}
        </ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
