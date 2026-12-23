import type { SymbolViewProps } from 'expo-symbols'
import { type ReactNode, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  AppState,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Kicker } from '../components/ui/kicker'
import { ScreenTitle } from '../components/ui/screen'
import { SurfaceWash } from '../components/ui/surface-wash'
import { SymbolTile } from '../components/ui/symbol-tile'
import { font, radius, space } from '../components/ui/tokens'
import { Wordmark } from '../components/ui/wordmark'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { BatteryGuide } from './battery-guide-view'
import {
  needsSettings,
  type PermissionGrant,
  type PermissionSnapshot,
  type PermissionStep,
  pendingSteps,
} from './steps'
import {
  openAppSettings,
  readPermissions,
  requestBackgroundLocation,
  requestLocation,
  requestNotifications,
} from './system'

const PLATFORM = Platform.OS === 'ios' ? 'ios' : 'android'

// App Review rejects "Allow" or a way out before the iOS prompt (guideline 5.1.1).
const PROMPT_LABEL =
  PLATFORM === 'ios' ? strings.onboarding.continue : strings.onboarding.allow

const REQUESTS: Record<
  Exclude<PermissionStep, 'battery'>,
  () => Promise<PermissionGrant>
> = {
  location: requestLocation,
  background: requestBackgroundLocation,
  notifications: requestNotifications,
}

const GRANT_OF: Record<
  Exclude<PermissionStep, 'battery'>,
  (snapshot: PermissionSnapshot) => PermissionGrant
> = {
  location: (snapshot) => snapshot.location,
  background: (snapshot) => snapshot.background,
  notifications: (snapshot) => snapshot.notifications,
}

export function PermissionsFlow({ onDone }: { onDone: () => void }) {
  const flow = usePermissionSteps()
  const colors = useColors()
  const finished = flow.remaining !== null && flow.remaining.length === 0
  useEffect(() => {
    if (finished) onDone()
  }, [finished, onDone])
  const step = flow.remaining?.[0]
  if (!flow.remaining || !flow.snapshot)
    return (
      <FlowFrame>
        <ActivityIndicator color={colors.primary} />
      </FlowFrame>
    )
  if (!step) return null
  const total = Math.max(flow.total, flow.remaining.length)
  const current = total - flow.remaining.length + 1
  const progress = <StepProgress current={current} total={total} />
  if (step === 'battery')
    return (
      <FlowFrame>
        {progress}
        <BatteryGuide />
        <Button size='lg' onPress={flow.skip}>
          <ButtonText>{strings.onboarding.continue}</ButtonText>
        </Button>
      </FlowFrame>
    )
  return (
    <FlowFrame>
      {progress}
      <PermissionCard
        step={step}
        grant={GRANT_OF[step](flow.snapshot)}
        busy={flow.busy}
        onAllow={flow.allow}
        onSkip={PLATFORM === 'android' || flow.asked ? flow.skip : null}
      />
    </FlowFrame>
  )
}

function StepProgress({ current, total }: { current: number; total: number }) {
  const styles = useStyles()
  return (
    <View style={styles.progress}>
      <Wordmark />
      <Kicker>{strings.onboarding.stepOf(current, total)}</Kicker>
      <View style={styles.segments} accessibilityElementsHidden>
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            style={[styles.segment, index < current ? styles.complete : null]}
          />
        ))}
      </View>
    </View>
  )
}

function FlowFrame({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.flow,
        {
          paddingTop: insets.top + space.lg,
          paddingBottom: insets.bottom + space.lg,
          paddingLeft: insets.left + space.lg,
          paddingRight: insets.right + space.lg,
        },
      ]}
    >
      {children}
    </ScrollView>
  )
}

function PermissionCard({
  step,
  grant,
  busy,
  onAllow,
  onSkip,
}: {
  step: Exclude<PermissionStep, 'battery'>
  grant: PermissionGrant
  busy: boolean
  onAllow: () => void
  onSkip: (() => void) | null
}) {
  const styles = useStyles()
  const blocked = needsSettings(grant)
  return (
    <Card style={styles.permission}>
      <SurfaceWash />
      <SymbolTile name={ICONS[step]} />
      <ScreenTitle>{TITLES[step]}</ScreenTitle>
      <Text style={styles.body}>{BODIES[step]}</Text>
      {blocked ? (
        <Text style={styles.muted}>{strings.onboarding.deniedBody}</Text>
      ) : null}
      <View style={styles.actions}>
        <Button size='lg' disabled={busy} onPress={onAllow}>
          {busy ? (
            <ButtonSpinner />
          ) : (
            <ButtonText>
              {blocked ? strings.onboarding.openSettings : PROMPT_LABEL}
            </ButtonText>
          )}
        </Button>
        {onSkip ? (
          <Button variant='ghost' disabled={busy} onPress={onSkip}>
            <ButtonText>{strings.onboarding.skip}</ButtonText>
          </Button>
        ) : null}
      </View>
    </Card>
  )
}

const ICONS: Record<
  Exclude<PermissionStep, 'battery'>,
  SymbolViewProps['name']
> = {
  location: {
    ios: 'location.fill',
    android: 'my_location',
    web: 'my_location',
  },
  background: {
    ios: 'location.circle.fill',
    android: 'location_on',
    web: 'location_on',
  },
  notifications: {
    ios: 'bell.fill',
    android: 'notifications',
    web: 'notifications',
  },
}

const TITLES = {
  location: strings.onboarding.locationTitle,
  background: strings.onboarding.backgroundTitle,
  notifications: strings.onboarding.notificationsTitle,
}

const BODIES = {
  location: strings.onboarding.locationBody,
  background:
    PLATFORM === 'ios'
      ? strings.onboarding.backgroundIos
      : strings.onboarding.backgroundBody,
  notifications: strings.onboarding.notificationsBody,
}

const usePermissionSteps = () => {
  const [snapshot, setSnapshot] = useState<PermissionSnapshot | null>(null)
  const [total, setTotal] = useState(0)
  const [skipped, setSkipped] = useState<ReadonlySet<PermissionStep>>(new Set())
  const [requested, setRequested] = useState<PermissionStep | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    void readPermissions().then((initial) => {
      setSnapshot(initial)
      setTotal(pendingSteps(initial, PLATFORM).length)
    })
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void readPermissions().then(setSnapshot)
    })
    return () => subscription.remove()
  }, [])
  const remaining = snapshot
    ? pendingSteps(snapshot, PLATFORM).filter((step) => !skipped.has(step))
    : null
  const current = remaining?.[0]
  const asked =
    snapshot !== null &&
    current !== undefined &&
    current !== 'battery' &&
    (requested === current || needsSettings(GRANT_OF[current](snapshot)))
  const skip = () => {
    if (current) setSkipped((steps) => new Set([...steps, current]))
  }
  const allow = () => {
    if (!current || current === 'battery' || !snapshot) return
    setBusy(true)
    const action = needsSettings(GRANT_OF[current](snapshot))
      ? openAppSettings()
      : REQUESTS[current]()
    void action
      .catch(() => undefined)
      .then(readPermissions)
      .then((latest) => {
        setSnapshot(latest)
        setRequested(current)
        setBusy(false)
      })
  }
  return { snapshot, remaining, total, busy, asked, skip, allow }
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flow: { flexGrow: 1, gap: space.lg, justifyContent: 'center' },
  progress: { gap: space.md },
  segments: { flexDirection: 'row', gap: space.xs },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.muted,
  },
  complete: { backgroundColor: colors.primary },
  permission: { padding: space.xl, gap: space.lg },
  body: { ...font.body, color: colors.foreground },
  muted: { ...font.body, color: colors.mutedForeground },
  actions: { gap: space.sm },
}))
