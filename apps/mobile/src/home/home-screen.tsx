import { useRouter } from 'expo-router'
import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSession } from '../auth/session'
import { BikeHeroImage } from '../bike/bike-hero-image'
import { useActiveBike, useBikes } from '../bike/queries'
import { Button, ButtonText } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { formatNumber } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { HealthChip } from '../papers/health-chip'
import { daysUntil } from '../papers/legal-status'
import { useBikeDocuments, useBikeFinesSummary } from '../papers/queries'
import { useToday } from '../papers/use-today'
import { createStyles, useColors } from '../theme/use-theme'

export function HomeScreen() {
  const styles = useStyles()
  const { data: bikes, isPending } = useBikes()
  const active = useActiveBike()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={styles.screen}
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: (Platform.OS === 'android' ? insets.top : 0) + space.sm },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Greeting />
      {isPending ? (
        <View style={styles.content}>
          <Skeleton height={220} rounded='lg' />
          <Skeleton height={72} rounded='lg' />
          <Skeleton height={160} rounded='lg' />
        </View>
      ) : active.data ? (
        <BikeHero
          bikeId={active.data.id}
          name={
            [active.data.brand, active.data.model].filter(Boolean).join(' ') ||
            active.data.name
          }
        />
      ) : bikes !== undefined && bikes.length > 0 ? (
        <NoActiveBike />
      ) : (
        <EmptyBikes />
      )}
    </ScrollView>
  )
}

function Greeting() {
  const styles = useStyles()
  const user = useSession((state) => state.user)
  const colors = useColors()
  const { push } = useRouter()
  return (
    <View style={styles.greeting}>
      <View style={styles.brandRow}>
        <View style={styles.wordmark}>
          <SymbolView
            name={{ ios: 'mountain.2', android: 'landscape', web: 'landscape' }}
            size={30}
            tintColor={colors.primary}
          />
          <Text style={styles.appName}>{strings.appName}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={strings.vehicle.reminders.title}
            onPress={() => push('/reminders')}
            style={styles.headerButton}
          >
            <SymbolView
              name={{
                ios: 'bell',
                android: 'notifications_none',
                web: 'notifications_none',
              }}
              size={24}
              tintColor={colors.foreground}
            />
          </Pressable>
          {hasBackend ? (
            <Pressable
              accessibilityRole='button'
              accessibilityLabel={strings.account.title}
              onPress={() => push('/account')}
              style={styles.headerButton}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarLetter}>
                  {user?.name?.slice(0, 1).toUpperCase() ?? 'R'}
                </Text>
              </View>
            </Pressable>
          ) : null}
        </View>
      </View>
      <Text style={styles.hello}>
        {user?.name
          ? `${strings.home.greeting}, ${user.name.split(' ')[0]}`
          : strings.home.greetingFallback}
      </Text>
      <Text style={styles.subtitle}>{strings.home.subtitle}</Text>
    </View>
  )
}

function BikeHero({ bikeId, name }: { bikeId: string; name: string }) {
  const styles = useStyles()
  return (
    <View style={styles.content}>
      <View style={styles.hero}>
        <BikeHeroImage style={styles.heroImage} />
        <View style={styles.heroFooter}>
          <View style={styles.heroIdentity}>
            <Text style={styles.bikeName}>{name}</Text>
            {hasBackend ? <BikePlate bikeId={bikeId} /> : null}
          </View>
          {hasBackend ? <HealthChip bikeId={bikeId} /> : null}
        </View>
      </View>
      <QuickActions />
      {hasBackend ? <VehicleState bikeId={bikeId} /> : null}
    </View>
  )
}

function BikePlate({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const documents = useBikeDocuments(bikeId)
  if (documents.isPending)
    return <Skeleton height={20} width={72} rounded='md' />
  return documents.data?.plate ? (
    <Text style={styles.plate}>{documents.data.plate}</Text>
  ) : null
}

function QuickActions() {
  const styles = useStyles()
  const colors = useColors()
  const { push } = useRouter()
  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={strings.home.actions.ride}
        android_ripple={{ color: colors.pressed }}
        onPress={() => push('/record')}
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
        onPress={() => push('/(tabs)/history')}
      />
      <ActionButton
        icon={{
          ios: 'clock.arrow.circlepath',
          android: 'history',
          web: 'history',
        }}
        label={strings.home.actions.history}
        onPress={() => push('/(tabs)/history')}
      />
      <ActionButton
        icon={{ ios: 'wrench.and.screwdriver', android: 'build', web: 'build' }}
        label={strings.home.actions.maintenance}
        onPress={() => push('/maintenance')}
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
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{strings.home.vehicleState}</Text>
      <View style={styles.card}>
        <DocumentStateRow bikeId={bikeId} document='soat' />
        <DocumentStateRow bikeId={bikeId} document='inspection' />
        <FinesStateRow bikeId={bikeId} />
      </View>
    </View>
  )
}

function DocumentStateRow({
  bikeId,
  document,
}: {
  bikeId: string
  document: 'soat' | 'inspection'
}) {
  const today = useToday()
  const documents = useBikeDocuments(bikeId)
  if (documents.isPending) return <Skeleton height={46} rounded='md' />
  const expiresOn =
    document === 'soat'
      ? documents.data?.soatExpiresOn
      : documents.data?.inspectionExpiresOn
  const days = expiresOn ? daysUntil(expiresOn, today) : null
  return (
    <StateRow
      icon={
        document === 'soat'
          ? {
              ios: 'checkmark.shield',
              android: 'verified_user',
              web: 'verified_user',
            }
          : { ios: 'wrench.and.screwdriver', android: 'build', web: 'build' }
      }
      label={
        document === 'soat' ? strings.papers.soat : strings.papers.inspection
      }
      detail={
        days === null
          ? strings.papers.statusNone
          : days < 0
            ? strings.papers.expired
            : `${strings.papers.validIn} ${formatNumber(days, locale)} ${strings.papers.days}`
      }
      ok={days !== null && days >= 0}
    />
  )
}

function FinesStateRow({ bikeId }: { bikeId: string }) {
  const fines = useBikeFinesSummary(bikeId)
  if (fines.isPending) return <Skeleton height={46} rounded='md' />
  const overdue = fines.data?.overdueCount ?? 0
  return (
    <StateRow
      icon={{
        ios: 'ticket',
        android: 'confirmation_number',
        web: 'confirmation_number',
      }}
      label={strings.papers.finesTitle}
      detail={
        fines.data?.checkedAt
          ? overdue > 0
            ? strings.home.finesOverdue
            : strings.home.finesClean
          : strings.papers.statusNone
      }
      ok={fines.data?.checkedAt != null && overdue === 0}
    />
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
      <View style={styles.rowIcon}>
        <SymbolView name={icon} size={22} tintColor={colors.foreground} />
      </View>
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
  const { push } = useRouter()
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
        <Button onPress={() => push('/(tabs)/bike')}>
          <ButtonText>{strings.home.addBike}</ButtonText>
        </Button>
      </View>
    </View>
  )
}

function EmptyBikes() {
  const styles = useStyles()
  const colors = useColors()
  const { push } = useRouter()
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
        <Button onPress={() => push('/(tabs)/bike')}>
          <ButtonText>{strings.home.addBike}</ButtonText>
        </Button>
      </View>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: space.xl },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.md,
  },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  headerActions: { flexDirection: 'row', gap: space.xs },
  headerButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { ...font.label, color: colors.primary },
  greeting: {
    paddingHorizontal: space.lg,
    gap: 2,
  },
  appName: { ...font.title, fontStyle: 'italic', color: colors.foreground },
  hello: { ...font.title, color: colors.foreground, marginTop: space.sm },
  subtitle: { ...font.body, color: colors.mutedForeground },
  content: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.lg },
  hero: {
    height: 250,
    justifyContent: 'flex-end',
    marginHorizontal: -space.lg,
  },
  heroImage: { width: '100%', height: 245, position: 'absolute', top: 0 },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    padding: space.md,
    marginHorizontal: space.lg,
    boxShadow: `0 2px 5px ${colors.shadow}`,
  },
  heroIdentity: { flex: 1, alignItems: 'flex-start', gap: space.xs },
  bikeName: { ...font.heading, color: colors.foreground },
  plate: {
    ...font.label,
    color: colors.foreground,
    backgroundColor: colors.muted,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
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
  actionLabel: { ...font.label, fontSize: 11, color: colors.foreground },
  actionLabelPrimary: { color: colors.primaryForeground, fontWeight: '700' },
  section: { gap: space.md },
  sectionTitle: { ...font.heading, color: colors.foreground },
  card: { gap: space.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: MIN_TOUCH,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowIcon: {
    width: 32,
    height: 32,
    backgroundColor: colors.muted,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { ...font.label, color: colors.foreground, flexShrink: 1 },
  rowEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    flexShrink: 1,
    marginLeft: 'auto',
  },
  rowDetail: {
    ...font.label,
    fontWeight: '400',
    fontSize: 11,
    color: colors.mutedForeground,
  },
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
