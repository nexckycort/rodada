import { useRouter } from 'expo-router'
import { Platform, Text } from 'react-native'
import { useSession } from '../auth/session'
import { useAccess, useRequestAccess } from '../auto-ride/queries'
import { Button, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { SwitchRow } from '../components/ui/switch-row'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { useSosContacts } from '../sos/contacts'
import { createStyles } from '../theme/use-theme'
import { testAlarm } from './alarm'
import { CalibrationCard } from './calibration-card'
import { canDetectCrashes } from './native'
import { saveCrashSettings, useCrashSettings } from './settings'

const text = strings.crash

export function CrashDetectionScreen() {
  return (
    <ScrollScreen edges='bottom'>
      {canDetectCrashes() ? <Detection /> : <Unavailable />}
    </ScrollScreen>
  )
}

function Detection() {
  const enabled = useCrashSettings((state) => state.enabled)
  return (
    <>
      <EnableCard />
      {enabled ? <NotificationsCard /> : null}
      <AfterCard />
      <TestCard />
      <LimitsCard />
      <CalibrationCard />
    </>
  )
}

function Unavailable() {
  const styles = useStyles()
  return (
    <Card>
      <Text style={styles.beta}>{text.beta}</Text>
      <Text style={styles.body}>{text.unavailable}</Text>
    </Card>
  )
}

function EnableCard() {
  const styles = useStyles()
  const enabled = useCrashSettings((state) => state.enabled)
  return (
    <Card>
      <Text style={styles.beta}>{text.beta}</Text>
      <Text style={styles.body}>{text.intro}</Text>
      <Text style={styles.strong}>{text.honest}</Text>
      <SwitchRow
        label={text.enable}
        hint={text.battery}
        value={enabled}
        onChange={(next) => void saveCrashSettings({ enabled: next })}
      />
    </Card>
  )
}

function NotificationsCard() {
  const styles = useStyles()
  const access = useAccess()
  const { mutate, isPending } = useRequestAccess()
  if (access === undefined || access.notifications === 'granted') return null
  return (
    <Card style={styles.pending}>
      <CardTitle>{text.notifications.title}</CardTitle>
      <Text style={styles.body}>{text.notifications.body}</Text>
      <Button
        disabled={isPending}
        onPress={() => mutate({ step: 'notifications', access })}
      >
        <ButtonText>
          {access.notifications === 'blocked'
            ? text.notifications.openSettings
            : text.notifications.allow}
        </ButtonText>
      </Button>
    </Card>
  )
}

function AfterCard() {
  const styles = useStyles()
  const { push } = useRouter()
  return (
    <Card>
      <CardTitle>{text.after.title}</CardTitle>
      <Text style={styles.body}>{text.after.sound}</Text>
      {hasBackend ? (
        <EmailPlan />
      ) : (
        <Text style={styles.body}>{text.after.noServer}</Text>
      )}
      <Text style={styles.body}>{text.after.noSms}</Text>
      <Button variant='secondary' onPress={() => push('/sos')}>
        <ButtonText>{text.after.contacts}</ButtonText>
      </Button>
    </Card>
  )
}

function EmailPlan() {
  const styles = useStyles()
  const { push } = useRouter()
  const signedOut = useSession((state) => state.status === 'signedOut')
  const emails = useSosContacts(
    (state) => state.contacts.filter((contact) => contact.email).length
  )
  if (signedOut)
    return (
      <>
        <Text style={styles.body}>{text.after.signedOut}</Text>
        <Button variant='secondary' onPress={() => push('/account/sign-in')}>
          <ButtonText>{text.after.signIn}</ButtonText>
        </Button>
      </>
    )
  if (emails === 0)
    return <Text style={styles.body}>{text.after.noEmails}</Text>
  return (
    <>
      <Text style={styles.body}>{text.after.emails(emails)}</Text>
      <Text style={styles.body}>{text.after.emailLimits}</Text>
    </>
  )
}

function TestCard() {
  const styles = useStyles()
  return (
    <Card>
      <CardTitle>{text.test.title}</CardTitle>
      <Text style={styles.body}>{text.test.body}</Text>
      <Button variant='secondary' onPress={testAlarm}>
        <ButtonText>{text.test.button}</ButtonText>
      </Button>
    </Card>
  )
}

function LimitsCard() {
  const styles = useStyles()
  return (
    <Card>
      <CardTitle>{text.limits.title}</CardTitle>
      <Text style={styles.body}>{text.limits.slow}</Text>
      <Text style={styles.body}>{text.limits.phone}</Text>
      <Text style={styles.body}>{text.limits.recording}</Text>
      <Text style={styles.body}>
        {Platform.OS === 'ios' ? text.limits.ios : text.limits.android}
      </Text>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  beta: { ...font.caption, color: colors.primary },
  body: { ...font.body, color: colors.foreground },
  strong: { ...font.body, fontWeight: '700', color: colors.foreground },
  pending: {
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primary,
  },
}))
