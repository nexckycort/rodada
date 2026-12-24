import type { PlannedRoute } from '@rodada/contracts'
import { useRouter } from 'expo-router'
import { Alert, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { StatGrid, StatTile } from '../components/ui/stat-tile'
import { font, space } from '../components/ui/tokens'
import { formatRoundDistance } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { PlanNotes, PlanTiles } from '../routes/plan-facts'
import { useSaveRoute } from '../routes/queries'
import { useFormat } from '../settings/use-format'
import { createStyles } from '../theme/use-theme'
import { usePlan } from './plan-provider'
import { planErrorText, planName } from './plan-text'
import { toNewRoute } from './planned-route'

export function AccountNeeded() {
  const styles = useStyles()
  const { push } = useRouter()
  return (
    <Card>
      <CardTitle>{strings.plan.accountTitle}</CardTitle>
      <Text style={styles.body}>{strings.plan.accountBody}</Text>
      <Button onPress={() => push('/account/sign-in')}>
        <ButtonText>{strings.account.signIn}</ButtonText>
      </Button>
    </Card>
  )
}

export function PlanFooter() {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const { draft, ready, planning, error, submit } = usePlan()
  return (
    <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
      {error ? (
        <Text accessibilityLiveRegion='polite' style={styles.error}>
          {planErrorText(error, draft.trip, strings.plan.errors)}
        </Text>
      ) : null}
      <Button
        size='xl'
        disabled={!ready || planning}
        onPress={() => submit(draft)}
      >
        {planning ? (
          <ButtonSpinner />
        ) : (
          <ButtonIcon name={{ ios: 'map', android: 'route', web: 'route' }} />
        )}
        <ButtonText>{strings.plan.submit}</ButtonText>
      </Button>
    </View>
  )
}

export function PlannedCard({ route }: { route: PlannedRoute }) {
  const format = useFormat()
  return (
    <Card>
      <StatGrid>
        <StatTile
          label={strings.routes.distance}
          value={format.distance(route.distanceM)}
        />
        <PlanTiles
          plan={{ durationS: route.durationS, bends: route.curves.bends }}
        />
      </StatGrid>
      <PlanNotes
        plan={{
          unpavedM: route.surface.unpavedM,
          unknownM: route.surface.unknownM,
          tollM: route.tollM,
          highwayM: route.highwayM,
        }}
      />
      <SaveButton route={route} />
      <AnotherLoopButton />
      <EditButton />
    </Card>
  )
}

function SaveButton({ route }: { route: PlannedRoute }) {
  const { replace } = useRouter()
  const { draft } = usePlan()
  const { units } = useFormat()
  const { mutate, isPending } = useSaveRoute()
  const onSave = () => {
    const planned = toNewRoute(
      route,
      draft,
      planName(draft, strings.plan.names, (meters) =>
        formatRoundDistance(meters, locale, units)
      )
    )
    if (planned === null) return Alert.alert(strings.plan.saveError)
    mutate(planned, {
      onSuccess: (id) => replace({ pathname: '/route/[id]', params: { id } }),
      onError: () => Alert.alert(strings.plan.saveError),
    })
  }
  return (
    <Button size='lg' disabled={isPending} onPress={onSave}>
      {isPending ? (
        <ButtonSpinner />
      ) : (
        <ButtonIcon
          name={{ ios: 'bookmark', android: 'bookmark', web: 'bookmark' }}
        />
      )}
      <ButtonText>{strings.plan.save}</ButtonText>
    </Button>
  )
}

function AnotherLoopButton() {
  const { draft, submit } = usePlan()
  if (draft.trip !== 'loop') return null
  return (
    <Button
      variant='outline'
      onPress={() => submit({ ...draft, variant: draft.variant + 1 })}
    >
      <ButtonIcon
        name={{
          ios: 'arrow.triangle.2.circlepath',
          android: 'autorenew',
          web: 'autorenew',
        }}
      />
      <ButtonText>{strings.plan.another}</ButtonText>
    </Button>
  )
}

function EditButton() {
  const { draft, change } = usePlan()
  return (
    <Button variant='ghost' onPress={() => change(draft)}>
      <ButtonIcon name={{ ios: 'pencil', android: 'edit', web: 'edit' }} />
      <ButtonText>{strings.plan.edit}</ButtonText>
    </Button>
  )
}

const useStyles = createStyles((colors) => ({
  footer: {
    gap: space.sm,
    paddingTop: space.md,
    paddingHorizontal: space.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  body: { ...font.body, color: colors.mutedForeground },
  error: { ...font.label, color: colors.destructive },
}))
