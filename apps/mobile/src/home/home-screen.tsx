import type { Bike } from '@rodada/core'
import { useRouter } from 'expo-router'
import type { SymbolViewProps } from 'expo-symbols'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSession } from '../auth/session'
import { BikeHeroImage } from '../bike/bike-hero-image'
import { useActiveBike } from '../bike/queries'
import { Button, ButtonText } from '../components/ui/button'
import { Icon } from '../components/ui/icon'
import { Section, SectionHeader } from '../components/ui/section'
import { Skeleton } from '../components/ui/skeleton'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { Wordmark } from '../components/ui/wordmark'
import { AttentionList } from '../garage/attention-list'
import { kmText } from '../garage/due-text'
import { HealthBadge } from '../garage/health-badge'
import { COST_ICON, FUEL_ICON, serviceIcon } from '../garage/icons'
import { useGarage } from '../garage/queries'
import { strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { PicoYPlacaCard } from '../pico-y-placa/pico-y-placa-card'
import { createStyles, useColors } from '../theme/use-theme'

export function HomeScreen() {
  const styles = useStyles()
  const active = useActiveBike()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: insets.top + space.sm },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Greeting />
      {active.isPending ? (
        <View style={styles.content}>
          <Skeleton height={220} rounded='lg' />
          <Skeleton height={72} rounded='lg' />
          <Skeleton height={160} rounded='lg' />
        </View>
      ) : active.data ? (
        <BikeSummary bike={active.data} />
      ) : (
        <AddBikePrompt />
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
        <Wordmark />
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={strings.garage.reminders.title}
            onPress={() => push('/reminders')}
            style={styles.headerButton}
          >
            <Icon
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

function BikeSummary({ bike }: { bike: Bike }) {
  const styles = useStyles()
  const { push } = useRouter()
  const garage = useGarage(bike.id)
  return (
    <View style={styles.content}>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={bike.name}
        onPress={() => push('/(tabs)/bike')}
        style={styles.hero}
      >
        <BikeHeroImage style={styles.heroImage} />
        <View style={styles.heroFooter}>
          <View style={styles.heroIdentity}>
            <Text numberOfLines={1} style={styles.bikeName}>
              {[bike.brand, bike.model].filter(Boolean).join(' ') || bike.name}
            </Text>
            <Text style={styles.bikeMeta}>
              {[bike.plate, kmText(bike.odometerKm)]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          {garage.data ? (
            <HealthBadge bike={bike} garage={garage.data} />
          ) : null}
        </View>
      </Pressable>
      <PicoYPlacaCard plate={bike.plate} />
      <QuickActions bikeId={bike.id} />
      <Section>
        <SectionHeader title={strings.garage.next} />
        {garage.data ? (
          <AttentionList bike={bike} garage={garage.data} limit={3} />
        ) : (
          <Skeleton height={160} rounded='lg' />
        )}
      </Section>
    </View>
  )
}

function QuickActions({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const { push } = useRouter()
  return (
    <View style={styles.actions}>
      <ActionButton
        icon={FUEL_ICON}
        label={strings.home.actions.fuel}
        onPress={() => push({ pathname: '/garage/fuel', params: { bikeId } })}
      />
      <ActionButton
        icon={serviceIcon('general-inspection')}
        label={strings.home.actions.service}
        onPress={() =>
          push({ pathname: '/garage/service', params: { bikeId } })
        }
      />
      <ActionButton
        icon={COST_ICON}
        label={strings.home.actions.expense}
        onPress={() =>
          push({ pathname: '/garage/expense', params: { bikeId } })
        }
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
      <Icon name={icon} size={22} tintColor={colors.foreground} />
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  )
}

function AddBikePrompt() {
  const styles = useStyles()
  const colors = useColors()
  const { push } = useRouter()
  return (
    <View style={styles.content}>
      <BikeHeroImage style={styles.promptImage} />
      <View style={styles.empty}>
        <Icon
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
        <Button
          onPress={() =>
            push({ pathname: '/bike/[id]', params: { id: 'new' } })
          }
        >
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
  hello: {
    ...font.display,
    color: colors.foreground,
    marginTop: space.sm,
    textTransform: 'uppercase',
  },
  subtitle: { ...font.body, color: colors.mutedForeground },
  content: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.lg },
  hero: {
    height: 250,
    justifyContent: 'flex-end',
    marginHorizontal: -space.lg,
  },
  heroImage: { width: '100%', height: 245, position: 'absolute', top: 0 },
  promptImage: { height: 220, marginHorizontal: -space.lg },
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
  bikeMeta: { ...font.label, color: colors.mutedForeground },
  bikeName: { ...font.heading, color: colors.foreground },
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
  actionLabel: { ...font.label, fontSize: 11, color: colors.foreground },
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
