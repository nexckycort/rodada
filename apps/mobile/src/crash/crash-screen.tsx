import { useKeepAwake } from 'expo-keep-awake'
import { router } from 'expo-router'
import { type ReactNode, useEffect, useState } from 'react'
import {
  Alert,
  BackHandler,
  Linking,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { CenteredMessage } from '../components/ui/screen'
import { font, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { AlertButton, CallButton } from '../sos/actions'
import { useSosContacts } from '../sos/contacts'
import { createStyles } from '../theme/use-theme'
import { type CrashAlarm, explainAlarm, imFine, useCrashAlarm } from './alarm'
import type { CrashAnswer } from './events'
import { FineButton } from './fine-button'
import { useDelivery } from './outbox'

const text = strings.crash

export function CrashScreen() {
  const alarm = useCrashAlarm((state) => state.alarm)
  useEffect(
    () =>
      useCrashAlarm.subscribe((state, previous) => {
        if (state.alarm === null && previous.alarm !== null) leave()
      }),
    []
  )
  if (alarm === null) return <NoAlarm />
  if (alarm.phase === 'answered') return <Answered />
  return (
    <Ringing>
      {alarm.phase === 'counting' ? (
        <Counting alarm={alarm} />
      ) : alarm.kind === 'test' ? (
        <TestExpired />
      ) : (
        <Expired />
      )}
    </Ringing>
  )
}

function Ringing({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const window = useWindowDimensions()
  const insets = useSafeAreaInsets()
  useKeepAwake()
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => back.remove()
  }, [])
  const landscape = window.width > window.height
  return (
    <View
      style={[
        styles.ringing,
        landscape ? styles.sideBySide : null,
        { paddingBottom: insets.bottom, paddingRight: insets.right },
      ]}
    >
      <Page>{children}</Page>
      <View
        style={
          landscape
            ? [styles.fineSide, { paddingTop: insets.top + space.lg }]
            : styles.fineBelow
        }
      >
        <FineButton onPress={() => void imFine()} />
      </View>
    </View>
  )
}

function Page({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + space.xl,
          paddingBottom: insets.bottom + space.xl,
          paddingLeft: insets.left + space.xl,
          paddingRight: insets.right + space.xl,
        },
      ]}
    >
      {children}
    </ScrollView>
  )
}

function Counting({ alarm }: { alarm: CrashAlarm }) {
  const styles = useStyles()
  return (
    <>
      {alarm.kind === 'test' ? (
        <Text style={styles.testing}>{text.alarm.testing}</Text>
      ) : null}
      <Heading>{text.alarm.counting}</Heading>
      <Text style={styles.body}>{text.alarm.countingBody}</Text>
      <SecondsLeft deadline={alarm.deadline} />
    </>
  )
}

function SecondsLeft({ deadline }: { deadline: number }) {
  const styles = useStyles()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000))
  return (
    <Text
      accessibilityLabel={text.alarm.seconds(seconds)}
      maxFontSizeMultiplier={1.2}
      style={styles.seconds}
    >
      {seconds}
    </Text>
  )
}

function TestExpired() {
  const styles = useStyles()
  return (
    <>
      <Heading>{text.alarm.testExpired}</Heading>
      <Text style={styles.body}>{text.alarm.testExpiredBody}</Text>
    </>
  )
}

function Expired() {
  const styles = useStyles()
  const contact = useSosContacts((state) => state.contacts[0])
  const delivery = useDelivery((state) => state.delivery)
  return (
    <>
      <Heading>{text.alarm.expired}</Heading>
      <Text style={styles.body}>{text.alarm.expiredBody}</Text>
      <CallButton />
      {contact ? (
        <CallContact name={contact.name} phone={contact.phone} />
      ) : null}
      {contact ? <AlertButton /> : null}
      <Text accessibilityLiveRegion='polite' style={styles.body}>
        {text.alarm[delivery]}
      </Text>
    </>
  )
}

function CallContact({ name, phone }: { name: string; phone: string }) {
  return (
    <Button
      size='xl'
      variant='outline'
      onPress={() =>
        void Linking.openURL(`tel:${phone}`).catch(() =>
          Alert.alert(strings.sos.callError(phone))
        )
      }
    >
      <ButtonIcon name={{ ios: 'phone.fill', android: 'call', web: 'call' }} />
      <ButtonText>{text.alarm.callContact(name)}</ButtonText>
    </Button>
  )
}

function Answered() {
  const styles = useStyles()
  return (
    <Page>
      <Heading>{text.answered.title}</Heading>
      <Text style={styles.body}>{text.answered.body}</Text>
      <Button size='xl' onPress={() => answer('falseAlarm')}>
        <ButtonText>{text.answered.falseAlarm}</ButtonText>
      </Button>
      <Button size='xl' variant='secondary' onPress={() => answer('fell')}>
        <ButtonText>{text.answered.fell}</ButtonText>
      </Button>
      <Button size='lg' variant='ghost' onPress={() => answer(null)}>
        <ButtonText>{text.answered.skip}</ButtonText>
      </Button>
    </Page>
  )
}

const answer = (given: CrashAnswer | null) =>
  void explainAlarm(given).catch(() => undefined)

function NoAlarm() {
  return (
    <CenteredMessage title={text.alarm.idle}>
      <Button onPress={leave}>
        <ButtonText>{text.alarm.back}</ButtonText>
      </Button>
    </CenteredMessage>
  )
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'))

function Heading({ children }: { children: string }) {
  const styles = useStyles()
  return (
    <Text
      accessibilityRole='header'
      accessibilityLiveRegion='assertive'
      style={styles.title}
    >
      {children}
    </Text>
  )
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, gap: space.lg },
  ringing: { flex: 1, backgroundColor: colors.background },
  sideBySide: { flexDirection: 'row' },
  fineBelow: { height: '34%', minHeight: 160, padding: space.lg },
  fineSide: { width: '42%', padding: space.lg },
  testing: { ...font.heading, color: colors.primary },
  title: { ...font.display, color: colors.destructive },
  body: { ...font.body, color: colors.foreground },
  seconds: {
    ...font.hero,
    color: colors.foreground,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
}))
