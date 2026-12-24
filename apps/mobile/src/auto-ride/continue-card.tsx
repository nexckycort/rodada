import { useRouter } from 'expo-router'
import { Alert, Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { createStyles } from '../theme/use-theme'
import { canContinue } from './plan'
import { useContinueRide, useEndedAlone } from './queries'

export function ContinueRideCard({ rideId }: { rideId: string }) {
  const styles = useStyles()
  const { replace } = useRouter()
  const idle = useRecorder((state) => state.ready && state.status === 'idle')
  const ended = useEndedAlone()
  const { mutate, isPending } = useContinueRide(rideId)
  if (!idle || !canContinue(ended.data ?? null, rideId, ended.dataUpdatedAt))
    return null
  return (
    <Card style={styles.card}>
      <CardTitle>{strings.autoRide.ended.title}</CardTitle>
      <Text style={styles.body}>{strings.autoRide.ended.body}</Text>
      <Button
        disabled={isPending}
        onPress={() =>
          mutate(undefined, {
            onSuccess: () => replace('/record'),
            onError: () => Alert.alert(strings.autoRide.ended.error),
          })
        }
      >
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.autoRide.ended.keepGoing}</ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  card: { borderColor: colors.primary },
  body: { ...font.body, color: colors.foreground },
}))
