import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { Skeleton } from '../components/ui/skeleton'
import { SwitchRow } from '../components/ui/switch-row'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { countEvents, deleteEvents, exportEvents } from './events'
import { saveCrashSettings, useCrashSettings } from './settings'

const text = strings.crash.calibrate

const EVENTS_KEY = ['crash', 'events'] as const

export function CalibrationCard() {
  const styles = useStyles()
  const keepsEvents = useCrashSettings((state) => state.keepsEvents)
  const { data } = useQuery({
    queryKey: EVENTS_KEY,
    queryFn: async () => countEvents(),
    staleTime: 0,
  })
  return (
    <Card>
      <CardTitle>{text.title}</CardTitle>
      <SwitchRow
        label={text.enable}
        hint={text.hint}
        value={keepsEvents}
        onChange={(next) => void saveCrashSettings({ keepsEvents: next })}
      />
      {data === undefined ? (
        <Skeleton width={180} height={18} />
      ) : (
        <Text style={styles.muted}>{text.count(data)}</Text>
      )}
      {data ? <EventActions /> : null}
    </Card>
  )
}

function EventActions() {
  const queryClient = useQueryClient()
  const { mutate, isPending } = useMutation({
    networkMode: 'always',
    mutationFn: () => exportEvents(text.export),
    onError: () => Alert.alert(text.exportError),
  })
  const remove = () => {
    deleteEvents()
    void queryClient.invalidateQueries({ queryKey: EVENTS_KEY })
  }
  const confirmDelete = () =>
    Alert.alert(text.deleteTitle, undefined, [
      { text: strings.common.cancel, style: 'cancel' },
      { text: strings.common.delete, style: 'destructive', onPress: remove },
    ])
  return (
    <>
      <Button variant='secondary' disabled={isPending} onPress={() => mutate()}>
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{text.export}</ButtonText>
      </Button>
      <Button variant='ghost' onPress={confirmDelete}>
        <ButtonText>{text.delete}</ButtonText>
      </Button>
    </>
  )
}

const useStyles = createStyles((colors) => ({
  muted: { ...font.label, color: colors.mutedForeground },
}))
