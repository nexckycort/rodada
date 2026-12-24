import { useQuery } from '@tanstack/react-query'
import { Platform, Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { Segmented } from '../components/ui/segmented'
import { Skeleton } from '../components/ui/skeleton'
import { SwitchRow } from '../components/ui/switch-row'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { type Access, type AccessStep, missingAccess } from './plan'
import { useAccess, useRequestAccess } from './queries'
import {
  saveAutoRide,
  START_MODES,
  type StartMode,
  useAutoRide,
} from './settings'
import { isTripWatchAvailable, startTripWatch, stopTripWatch } from './watch'

const PLATFORM = Platform.OS === 'ios' ? 'ios' : 'android'

const text = strings.autoRide

export function AutoRideScreen() {
  return (
    <ScrollScreen edges='bottom'>
      {isTripWatchAvailable() ? <StartCard /> : <Unavailable />}
      <EndCard />
      <LimitsCard />
    </ScrollScreen>
  )
}

const toggleWatch = async (enabled: boolean) => {
  await saveAutoRide({ enabled })
  if (!enabled) await stopTripWatch()
}

function StartCard() {
  const styles = useStyles()
  const enabled = useAutoRide((state) => state.enabled)
  return (
    <>
      <Card>
        <CardTitle>{text.start.title}</CardTitle>
        <Text style={styles.body}>{text.start.body}</Text>
        <SwitchRow
          label={text.start.enable}
          value={enabled}
          onChange={(next) => void toggleWatch(next).catch(() => undefined)}
        />
      </Card>
      {enabled ? <ActiveWatch /> : null}
    </>
  )
}

function ActiveWatch() {
  const styles = useStyles()
  const mode = useAutoRide((state) => state.mode)
  const access = useAccess()
  if (access === undefined) return <Skeleton height={180} rounded='lg' />
  const step = missingAccess(access, PLATFORM, mode)[0]
  return (
    <>
      {step === undefined ? (
        <WatchStatus mode={mode} />
      ) : (
        <AccessCard step={step} access={access} />
      )}
      <Card>
        <CardTitle>{text.mode.title}</CardTitle>
        <Segmented
          options={START_MODES}
          value={mode}
          labels={text.mode.options}
          onChange={(next) => void saveAutoRide({ mode: next })}
        />
        <Text style={styles.body}>{text.mode.hints[mode]}</Text>
      </Card>
    </>
  )
}

function WatchStatus({ mode }: { mode: StartMode }) {
  const styles = useStyles()
  const { isPending, isError, refetch } = useQuery({
    queryKey: ['auto-ride', 'watch', mode],
    queryFn: async () => {
      await startTripWatch(mode)
      return true
    },
    staleTime: 0,
    gcTime: 0,
  })
  if (isPending) return <Skeleton height={68} rounded='lg' />
  return (
    <Card>
      <Text style={styles.body}>
        {isError ? text.start.failed : text.start.ready}
      </Text>
      {isError ? (
        <Button variant='secondary' onPress={() => void refetch()}>
          <ButtonText>{text.start.retry}</ButtonText>
        </Button>
      ) : null}
    </Card>
  )
}

function AccessCard({ step, access }: { step: AccessStep; access: Access }) {
  const styles = useStyles()
  const { mutate, isPending } = useRequestAccess()
  const blocked = access[step] === 'blocked'
  return (
    <Card style={styles.pending}>
      <CardTitle>{text.access[step].title}</CardTitle>
      <Text style={styles.body}>{text.access[step].body}</Text>
      <Button disabled={isPending} onPress={() => mutate({ step, access })}>
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>
          {blocked ? text.access.openSettings : text.access.continue}
        </ButtonText>
      </Button>
    </Card>
  )
}

function Unavailable() {
  const styles = useStyles()
  return (
    <Card>
      <CardTitle>{text.start.title}</CardTitle>
      <Text style={styles.body}>{text.start.unavailable}</Text>
    </Card>
  )
}

function EndCard() {
  const endsAlone = useAutoRide((state) => state.endsAlone)
  return (
    <Card>
      <CardTitle>{text.end.title}</CardTitle>
      <SwitchRow
        label={text.end.enable}
        hint={text.end.hint}
        value={endsAlone}
        onChange={(next) => void saveAutoRide({ endsAlone: next })}
      />
    </Card>
  )
}

function LimitsCard() {
  const styles = useStyles()
  return (
    <Card>
      <CardTitle>{text.limits.title}</CardTitle>
      <Text style={styles.body}>{text.limits.vehicles}</Text>
      <Text style={styles.body}>{text.limits.delay}</Text>
      <Text style={styles.body}>{text.limits[PLATFORM]}</Text>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
  pending: {
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primary,
  },
}))
