import { useRouter } from 'expo-router'
import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { Pressable, Text, View } from 'react-native'
import { useSession } from '../auth/session'
import { useActiveBike, useBikes } from '../bike/queries'
import { Button, ButtonText } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { formatNumber } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { daysUntil } from '../papers/legal-status'
import { useBikeDocuments, useBikeFinesSummary } from '../papers/queries'
import { useToday } from '../papers/use-today'
import { createStyles, useColors } from '../theme/use-theme'
import { vehicleHealth } from './vehicle-health'

export function HomeScreen() {
  const styles = useStyles()
  const { data: bikes, isPending } = useBikes()
  const active = useActiveBike()
  return (
    <View style={styles.screen}>
      <Greeting />
      {isPending ? (
        <View style={styles.content}>
          <Skeleton height={220} rounded='lg' />
          <Skeleton height={72} rounded='lg' />
          <Skeleton height={160} rounded='lg' />
        </View>
      ) : active.data ? (
        <BikeHero bikeId={active.data.id} name={active.data.name} />
      ) : bikes !== undefined && bikes.length > 0 ? (
        <NoActiveBike />
      ) : (
        <EmptyBikes />
      )}
    </View>
  )
}

function Greeting() {
  const styles = useStyles()
  const user = useSession((state) => state.user)
  return (
    <View style={styles.greeting}>
      <Text style={styles.appName}>{strings.appName}</Text>
      <Text style={styles.hello}>
        {user?.name
          ? `${strings.home.greeting}, ${user.name}`
          : strings.home.greetingFallback}
      </Text>
      <Text style={styles.subtitle}>{strings.home.subtitle}</Text>
    </View>
  )
}

function BikeHero({ bikeId, name }: { bikeId: string; name: string }) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View style={styles.content}>
      <View style={styles.hero}>
        <SymbolView
          name={{
            ios: 'motorcycle',
            android: 'two_wheeler',
            web: 'two_wheeler',
          }}
          size={72}
          tintColor={colors.primary}
        />
        <View style={styles.heroFooter}>
          <Text style={styles.bikeName}>{name}</Text>
          <View style={styles.heroMeta}>
            <BikePlate bikeId={bikeId} />
            <HealthChip bikeId={bikeId} />
          </View>
        </View>
      </View>
      <QuickActions />
      <VehicleState bikeId={bikeId} />
    </View>
  )
}

function BikePlate({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const documents = useBikeDocuments(bikeId)
  return <Text style={styles.plate}>{documents.data?.plate ?? '—'}</Text>
}

function HealthChip({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const colors = useColors()
  const today = useToday()
  const documents = useBikeDocuments(bikeId)
  const fines = useBikeFinesSummary(bikeId)
  if (documents.isPending || documents.isError) return null
  const health = vehicleHealth(documents.data, fines.data ?? null, today)
  const tint =
    health === 'ok'
      ? colors.success
      : health === 'expired'
        ? colors.destructive
        : colors.warning
  const label =
    health === 'ok'
      ? strings.home.healthOk
      : health === 'warning'
        ? strings.home.healthWarning
        : strings.home.healthExpired
  return (
    <View style={[styles.chip, { borderColor: tint }]}>
      <SymbolView
        name={{
          ios: health === 'ok' ? 'checkmark.circle' : 'exclamationmark.circle',
          android: health === 'ok' ? 'check_circle' : 'error_outline',
          web: health === 'ok' ? 'check_circle' : 'error_outline',
        }}
        size={14}
        tintColor={tint}
      />
      <Text style={[styles.chipText, { color: tint }]}>{label}</Text>
    </View>
  )
}

function QuickActions() {
  const styles = useStyles()
  const colors = useColors()
  const router = useRouter()
  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={strings.home.actions.ride}
        android_ripple={{ color: colors.pressed }}
        onPress={() => router.push('/record')}
        style={[styles.action, styles.actionPrimary]}
      >
        <SymbolView
          name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
          size={22}
          tintColor={colors.primaryForeground}
        />
        <Text style={[styles.actionLabel, styles.actionLabelPrimary]}>
          {strings.home.actions.ride}
        </Text>
      </Pressable>
      <ActionButton
        icon={{ ios: 'map', android: 'map', web: 'map' }}
        label={strings.home.actions.routes}
        onPress={() => router.push('/(tabs)/history')}
      />
      <ActionButton
        icon={{
          ios: 'clock.arrow.circlepath',
          android: 'history',
          web: 'history',
        }}
        label={strings.home.actions.history}
        onPress={() => router.push('/(tabs)/history')}
      />
      <ActionButton
        icon={{ ios: 'wrench.and.screwdriver', android: 'build', web: 'build' }}
        label={strings.home.actions.maintenance}
        onPress={() => router.push('/(tabs)/bike')}
      />
    </View>
  )
}

function ActionButton({
  icon,
  label,
  onPress,
}: {
  icon: SymbolViewProps['name']
  label: string
  onPress: () => void
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={label}
      android_ripple={{ color: colors.pressed }}
      onPress={onPress}
      style={styles.action}
    >
      <SymbolView name={icon} size={22} tintColor={colors.foreground} />
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  )
}

function VehicleState({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const today = useToday()
  const documents = useBikeDocuments(bikeId)
  const fines = useBikeFinesSummary(bikeId)
  const overdue = fines.data?.overdueCount ?? 0

  const inDays = (expiresOn: string | null) =>
    expiresOn === null ? null : daysUntil(expiresOn, today)

  const soatDays = documents.data?.soatExpiresOn
    ? inDays(documents.data.soatExpiresOn)
    : null
  const inspectionDays = documents.data?.inspectionExpiresOn
    ? inDays(documents.data.inspectionExpiresOn)
    : null

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{strings.home.vehicleState}</Text>
      <View style={styles.card}>
        <StateRow
          icon={{
            ios: 'checkmark.shield',
            android: 'verified_user',
            web: 'verified_user',
          }}
          label={strings.papers.soat}
          detail={
            documents.data?.soatExpiresOn != null && soatDays !== null
              ? `${strings.papers.validIn} ${formatNumber(soatDays, locale)} ${strings.papers.days}`
              : null
          }
          ok={documents.data?.soatExpiresOn != null}
        />
        <StateRow
          icon={{
            ios: 'wrench.and.screwdriver',
            android: 'build',
            web: 'build',
          }}
          label={strings.papers.inspection}
          detail={
            documents.data?.inspectionExpiresOn != null &&
            inspectionDays !== null
              ? `${strings.papers.validIn} ${formatNumber(inspectionDays, locale)} ${strings.papers.days}`
              : null
          }
          ok={documents.data?.inspectionExpiresOn != null}
        />
        <StateRow
          icon={{ ios: 'doc.text', android: 'description', web: 'description' }}
          label={strings.papers.finesTitle}
          detail={
            fines.data?.checkedAt != null
              ? overdue > 0
                ? strings.home.finesOverdue
                : strings.home.finesClean
              : null
          }
          ok={fines.data?.checkedAt != null && overdue === 0}
        />
      </View>
    </View>
  )
}

function StateRow({
  icon,
  label,
  detail,
  ok,
}: {
  icon: SymbolViewProps['name']
  label: string
  detail: string | null
  ok: boolean
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View style={styles.row}>
      <SymbolView name={icon} size={17} tintColor={colors.foreground} />
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowEnd}>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
        {ok ? (
          <SymbolView
            name={{
              ios: 'checkmark.circle.fill',
              android: 'check_circle',
              web: 'check_circle',
            }}
            size={20}
            tintColor={colors.success}
          />
        ) : null}
      </View>
    </View>
  )
}

function NoActiveBike() {
  const styles = useStyles()
  const colors = useColors()
  const router = useRouter()
  return (
    <View style={styles.content}>
      <View style={styles.empty}>
        <SymbolView
          name={{
            ios: 'motorcycle',
            android: 'two_wheeler',
            web: 'two_wheeler',
          }}
          size={40}
          tintColor={colors.primary}
        />
        <Text style={styles.emptyTitle}>{strings.home.noBikeTitle}</Text>
        <Text style={styles.emptyHint}>{strings.home.signInToStart}</Text>
        <Button onPress={() => router.push('/(tabs)/bike')}>
          <ButtonText>{strings.home.addBike}</ButtonText>
        </Button>
      </View>
    </View>
  )
}

function EmptyBikes() {
  const styles = useStyles()
  const colors = useColors()
  const router = useRouter()
  return (
    <View style={styles.content}>
      <View style={styles.empty}>
        <SymbolView
          name={{
            ios: 'motorcycle',
            android: 'two_wheeler',
            web: 'two_wheeler',
          }}
          size={40}
          tintColor={colors.primary}
        />
        <Text style={styles.emptyTitle}>{strings.home.noBikeTitle}</Text>
        <Text style={styles.emptyHint}>{strings.home.noBikeHint}</Text>
        <Button onPress={() => router.push('/(tabs)/bike')}>
          <ButtonText>{strings.home.addBike}</ButtonText>
        </Button>
      </View>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  greeting: {
    paddingHorizontal: space.xl,
    paddingTop: space.xl,
    gap: 2,
  },
  appName: { ...font.heading, color: colors.foreground },
  hello: { ...font.title, color: colors.foreground, marginTop: space.sm },
  subtitle: { ...font.body, color: colors.mutedForeground },
  content: { padding: space.xl, gap: space.lg },
  hero: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySubtle,
    borderWidth: 1,
    borderColor: colors.border,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.lg,
  },
  bikeName: { ...font.heading, color: colors.foreground, flexShrink: 1 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  plate: {
    ...font.label,
    color: colors.foreground,
    backgroundColor: colors.muted,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipText: { ...font.label, fontSize: 12 },
  actions: { flexDirection: 'row', gap: space.sm },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    minHeight: 68,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  actionLabel: { ...font.label, color: colors.foreground },
  actionLabelPrimary: { color: colors.primaryForeground, fontWeight: '700' },
  section: { gap: space.md },
  sectionTitle: { ...font.heading, color: colors.foreground },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: MIN_TOUCH,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLabel: { ...font.body, color: colors.foreground },
  rowEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginLeft: 'auto',
  },
  rowDetail: { ...font.label, color: colors.mutedForeground },
  empty: {
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xl,
  },
  emptyTitle: { ...font.heading, color: colors.foreground },
  emptyHint: {
    ...font.label,
    color: colors.mutedForeground,
    textAlign: 'center',
  },
}))
