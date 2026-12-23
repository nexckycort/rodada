import type { Bike } from '@rodada/core'
import { useRouter } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useEffect, useState } from 'react'
import { Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BikeHeroImage } from '../bike/bike-hero-image'
import { Button, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Skeleton } from '../components/ui/skeleton'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { formatMoney } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { MaintenanceScreen } from '../maintenance/maintenance-screen'
import { BikePapers, DocumentRow } from '../papers/documents-panel'
import { HealthChip } from '../papers/health-chip'
import { useBikeDocuments, useBikeFinesSummary } from '../papers/queries'
import { useToday } from '../papers/use-today'
import { setPicoYPlaca, usePreferences } from '../settings/preferences'
import { createStyles, useColors } from '../theme/use-theme'
import { bikeExpenses, type ExpenseMonth } from './expenses'
import {
  type PicoYPlacaCity,
  PICO_Y_PLACA_CITIES,
  picoYPlacaStatus,
  plateDigit,
} from './pico-y-placa'

type Tab = keyof typeof strings.vehicle.tabs

const TABS: readonly Tab[] = hasBackend
  ? ['summary', 'documents', 'maintenance', 'expenses']
  : ['summary', 'maintenance', 'expenses']

export function VehicleScreen({ bikes }: { bikes: readonly Bike[] }) {
  const styles = useStyles()
  const colors = useColors()
  const { push } = useRouter()
  const insets = useSafeAreaInsets()
  const [activeId, setActiveId] = useState(bikes[0]?.id ?? '')
  const bike = bikes.find((candidate) => candidate.id === activeId) ?? bikes[0]
  const [tab, setTab] = useState<Tab>('summary')
  if (bike === undefined) return null
  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={[
        styles.content,
        { paddingTop: (Platform.OS === 'android' ? insets.top : 0) + space.sm },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{bike.model ?? bike.name}</Text>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={strings.vehicle.editBike}
          hitSlop={8}
          onPress={() =>
            push({ pathname: '/bike/[id]', params: { id: bike.id } })
          }
          style={styles.headerButton}
        >
          <SymbolView
            name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }}
            size={24}
            tintColor={colors.foreground}
          />
        </Pressable>
      </View>
      <HeroCard bike={bike} />
      <TabRow value={tab} onChange={setTab} />
      {tab === 'summary' && hasBackend ? <SummaryTab bikeId={bike.id} /> : null}
      {tab === 'summary' && !hasBackend ? (
        <PicoYPlacaRow bikeId={bike.id} plate={null} />
      ) : null}
      {tab === 'documents' ? <BikePapers bikeId={bike.id} /> : null}
      {tab === 'maintenance' ? <MaintenanceScreen bike={bike} /> : null}
      {tab === 'expenses' ? <ExpensesTab bikeId={bike.id} /> : null}
      {bikes.length > 1 ? (
        <View style={styles.switcher}>
          {bikes.map((candidate) => (
            <Pressable
              key={candidate.id}
              accessibilityRole='button'
              onPress={() => setActiveId(candidate.id)}
              style={[
                styles.switcherChip,
                candidate.id === bike.id ? styles.switcherSelected : null,
              ]}
            >
              <Text
                style={
                  candidate.id === bike.id
                    ? styles.switcherLabelSelected
                    : styles.switcherLabel
                }
              >
                {candidate.name}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  )
}

function HeroCard({ bike }: { bike: Bike }) {
  const styles = useStyles()
  return (
    <View style={styles.hero}>
      <BikeHeroImage style={styles.heroImage} />
      <Text style={styles.brand}>{bike.brand ?? ''}</Text>
      <View style={styles.identity}>
        <Text style={styles.name}>{bike.model ?? bike.name}</Text>
        {hasBackend ? <HealthChip bikeId={bike.id} /> : null}
      </View>
      <View style={styles.metaRow}>
        {hasBackend ? <Plate bikeId={bike.id} /> : null}
        <Text style={styles.brand}>
          {`${strings.vehicle.motorcycle} · ${bike.name}`}
        </Text>
      </View>
    </View>
  )
}

function Plate({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const documents = useBikeDocuments(bikeId)
  return documents.data?.plate ? (
    <Text style={styles.plate}>{documents.data.plate}</Text>
  ) : null
}

function TabRow({
  value,
  onChange,
}: {
  value: Tab
  onChange: (tab: Tab) => void
}) {
  const styles = useStyles()
  return (
    <View style={styles.tabRow}>
      {TABS.map((candidate) => (
        <Pressable
          key={candidate}
          accessibilityRole='radio'
          accessibilityState={{ checked: candidate === value }}
          onPress={() => onChange(candidate)}
          style={[styles.tab, candidate === value ? styles.tabSelected : null]}
        >
          <Text
            numberOfLines={1}
            style={
              candidate === value ? styles.tabLabelSelected : styles.tabLabel
            }
          >
            {strings.vehicle.tabs[candidate]}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}

function SummaryTab({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const documents = useBikeDocuments(bikeId)
  const fines = useBikeFinesSummary(bikeId)
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{strings.vehicle.obligations}</Text>
      <View style={styles.obligations}>
        {documents.isPending ? (
          <Skeleton height={68} rounded='lg' />
        ) : (
          <DocumentRow
            name={strings.papers.soat}
            expiresOn={documents.data?.soatExpiresOn ?? null}
          />
        )}
        {documents.isPending ? (
          <Skeleton height={68} rounded='lg' />
        ) : (
          <DocumentRow
            name={strings.papers.inspection}
            expiresOn={documents.data?.inspectionExpiresOn ?? null}
          />
        )}
        {fines.isPending ? (
          <Skeleton height={68} rounded='lg' />
        ) : (
          <SummaryFinesRow
            loaded={fines.data?.checkedAt != null}
            overdueCount={fines.data?.overdueCount ?? 0}
            overdueTotal={fines.data?.overdueTotal ?? 0}
          />
        )}
        <PicoYPlacaRow bikeId={bikeId} plate={documents.data?.plate ?? null} />
      </View>
    </View>
  )
}

function SummaryFinesRow({
  loaded,
  overdueCount,
  overdueTotal,
}: {
  loaded: boolean
  overdueCount: number
  overdueTotal: number
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View style={styles.summaryRow}>
      <View style={styles.iconTile}>
        <SymbolView
          name={{
            ios: 'ticket',
            android: 'confirmation_number',
            web: 'confirmation_number',
          }}
          size={24}
          tintColor={colors.foreground}
        />
      </View>
      <View style={styles.summaryBody}>
        <Text style={styles.summaryTitle}>{strings.papers.finesTitle}</Text>
        <Text style={styles.summaryMeta}>
          {loaded ? strings.papers.finesSource : strings.papers.notChecked}
        </Text>
      </View>
      {loaded ? (
        <View style={styles.summaryEnd}>
          <Text style={styles.amount}>
            {formatMoney({ amount: overdueTotal, currency: 'COP' }, locale)}
          </Text>
          <StatusChip
            ok={overdueCount === 0}
            label={
              overdueCount === 0
                ? strings.papers.finesNone
                : strings.home.finesOverdue
            }
          />
        </View>
      ) : null}
    </View>
  )
}

function PicoYPlacaRow({
  bikeId,
  plate,
}: {
  bikeId: string
  plate: string | null
}) {
  const styles = useStyles()
  const colors = useColors()
  const today = useToday()
  const stored = usePreferences((state) => state.picoYPlaca[bikeId])
  const [editing, setEditing] = useState(false)
  const allowed =
    stored !== undefined &&
    picoYPlacaStatus(stored.city, stored.digit, today) === 'allowed'
  return (
    <View style={styles.picoCard}>
      <Pressable
        accessibilityRole='button'
        accessibilityState={{ expanded: editing }}
        android_ripple={{ color: colors.pressed }}
        onPress={() => setEditing((open) => !open)}
        style={styles.picoRow}
      >
        <View style={styles.iconTile}>
          <SymbolView
            name={{
              ios: 'car',
              android: 'directions_car',
              web: 'directions_car',
            }}
            size={24}
            tintColor={colors.foreground}
          />
        </View>
        <View style={styles.summaryBody}>
          <Text style={styles.summaryTitle}>
            {strings.vehicle.picoYPlaca.title}
          </Text>
          <Text style={styles.summaryMeta}>
            {stored !== undefined
              ? strings.vehicle.picoYPlaca.cities[stored.city]
              : strings.vehicle.picoYPlaca.setUp}
          </Text>
        </View>
        {stored !== undefined ? (
          <StatusChip
            ok={allowed}
            label={
              allowed
                ? strings.vehicle.picoYPlaca.canGoOut
                : strings.vehicle.picoYPlaca.cannotGoOut
            }
          />
        ) : (
          <SymbolView
            name={{
              ios: 'chevron.right',
              android: 'chevron_right',
              web: 'chevron_right',
            }}
            size={18}
            tintColor={colors.mutedForeground}
          />
        )}
      </Pressable>
      {editing ? (
        <View style={styles.picoForm}>
          {stored !== undefined ? (
            <>
              <Text style={styles.hint}>
                {strings.vehicle.picoYPlaca.source}
              </Text>
              <Button
                variant='outline'
                onPress={() => void setPicoYPlaca(bikeId, null)}
              >
                <ButtonText>{strings.vehicle.picoYPlaca.clear}</ButtonText>
              </Button>
            </>
          ) : (
            <PicoYPlacaForm
              bikeId={bikeId}
              plate={plate}
              onSaved={() => setEditing(false)}
            />
          )}
        </View>
      ) : null}
    </View>
  )
}

function StatusChip({ ok, label }: { ok: boolean; label: string }) {
  const styles = useStyles()
  const colors = useColors()
  const tint = ok ? colors.success : colors.destructive
  return (
    <View style={[styles.statusChip, { borderColor: tint }]}>
      <SymbolView
        name={{
          ios: ok ? 'checkmark' : 'xmark',
          android: ok ? 'check' : 'close',
          web: ok ? 'check' : 'close',
        }}
        size={14}
        tintColor={tint}
      />
      <Text style={[styles.statusChipText, { color: tint }]}>{label}</Text>
    </View>
  )
}

function PicoYPlacaForm({
  bikeId,
  plate,
  onSaved,
}: {
  bikeId: string
  plate: string | null
  onSaved: () => void
}) {
  const styles = useStyles()
  const digit = plateDigit(plate)
  const [city, setCity] = useState<PicoYPlacaCity | null>(null)
  const [manualDigit, setManualDigit] = useState<number | null>(null)
  const chosenDigit = manualDigit ?? digit
  return (
    <View style={styles.formGap}>
      <Text style={styles.hint}>{strings.vehicle.picoYPlaca.noConfig}</Text>
      <Text style={styles.label}>{strings.vehicle.picoYPlaca.city}</Text>
      <View style={styles.cityWrap}>
        {PICO_Y_PLACA_CITIES.map((candidate) => (
          <Pressable
            key={candidate}
            accessibilityRole='radio'
            accessibilityState={{ checked: city === candidate }}
            onPress={() => setCity(candidate)}
            style={[
              styles.cityChip,
              city === candidate ? styles.citySelected : null,
            ]}
          >
            <Text
              style={
                city === candidate ? styles.cityLabelSelected : styles.cityLabel
              }
            >
              {strings.vehicle.picoYPlaca.cities[candidate]}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>{strings.vehicle.picoYPlaca.digit}</Text>
      <View style={styles.cityWrap}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((candidate) => (
          <Pressable
            key={candidate}
            accessibilityRole='radio'
            accessibilityState={{ checked: chosenDigit === candidate }}
            onPress={() => setManualDigit(candidate)}
            style={[
              styles.cityChip,
              chosenDigit === candidate ? styles.citySelected : null,
            ]}
          >
            <Text
              style={
                chosenDigit === candidate
                  ? styles.cityLabelSelected
                  : styles.cityLabel
              }
            >
              {candidate}
            </Text>
          </Pressable>
        ))}
      </View>
      {city !== null && chosenDigit !== null ? (
        <Button
          onPress={() =>
            void setPicoYPlaca(bikeId, { city, digit: chosenDigit }).then(
              onSaved
            )
          }
        >
          <ButtonText>{strings.vehicle.picoYPlaca.save}</ButtonText>
        </Button>
      ) : null}
    </View>
  )
}

function ExpensesTab({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const [rows, setRows] = useState<readonly ExpenseMonth[] | null>(null)
  useEffect(() => {
    let alive = true
    void bikeExpenses(bikeId).then((found) => {
      if (alive) setRows(found)
    })
    return () => {
      alive = false
    }
  }, [bikeId])
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{strings.vehicle.expenses.title}</Text>
      {rows === null ? (
        <Skeleton height={64} rounded='lg' />
      ) : rows.length === 0 ? (
        <Card>
          <Text style={styles.hint}>{strings.vehicle.expenses.empty}</Text>
        </Card>
      ) : (
        <Card>
          {rows.map((row) => (
            <View key={row.month} style={styles.row}>
              <Text style={styles.rowLabel}>{row.month}</Text>
              <Text style={styles.rowDetail}>
                {formatMoney(
                  { amount: row.total, currency: row.currency },
                  locale
                )}
              </Text>
            </View>
          ))}
        </Card>
      )}
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  content: {
    paddingHorizontal: space.lg,
    gap: space.md,
    paddingBottom: space.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  headerTitle: { ...font.heading, color: colors.foreground, flex: 1 },
  headerButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { gap: 2 },
  heroImage: {
    height: 210,
    marginHorizontal: -space.lg,
    marginTop: -space.md,
  },
  brand: { ...font.label, fontWeight: '400', color: colors.mutedForeground },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  name: { ...font.title, color: colors.foreground, flexShrink: 1 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginTop: space.xs,
  },
  plate: {
    ...font.label,
    color: colors.foreground,
    backgroundColor: colors.card,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  tabRow: {
    flexDirection: 'row',
    gap: space.xs,
    backgroundColor: colors.card,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xs,
  },
  tab: {
    flex: 1,
    minHeight: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    paddingHorizontal: space.xs,
  },
  tabSelected: { backgroundColor: colors.primary },
  tabLabel: { ...font.label, fontSize: 11, color: colors.mutedForeground },
  tabLabelSelected: {
    ...font.label,
    fontSize: 11,
    color: colors.primaryForeground,
    fontWeight: '700',
  },
  section: { gap: space.md },
  obligations: { gap: space.sm },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 68,
    padding: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryBody: { flex: 1, gap: 2 },
  summaryTitle: { ...font.body, fontWeight: '700', color: colors.foreground },
  summaryMeta: {
    ...font.label,
    fontWeight: '400',
    fontSize: 11,
    color: colors.mutedForeground,
  },
  summaryEnd: { alignItems: 'flex-end', gap: 2 },
  amount: { ...font.heading, color: colors.foreground },
  picoCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  picoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 68,
    padding: space.md,
  },
  picoForm: {
    gap: space.md,
    paddingHorizontal: space.md,
    paddingBottom: space.md,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  statusChipText: { ...font.label, fontSize: 12 },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { ...font.heading, color: colors.foreground },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: MIN_TOUCH * 0.9,
  },
  rowLabel: { ...font.body, flexShrink: 1, color: colors.foreground },
  rowDetail: { ...font.label, flexShrink: 1, color: colors.mutedForeground },
  hint: { ...font.label, color: colors.mutedForeground },
  formGap: { gap: space.md },
  label: { ...font.label, color: colors.mutedForeground },
  cityWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cityChip: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
  },
  citySelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  cityLabel: { ...font.label, color: colors.foreground },
  cityLabelSelected: { color: colors.primaryForeground },
  switcher: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  switcherChip: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switcherSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  switcherLabel: { ...font.label, color: colors.foreground },
  switcherLabelSelected: { color: colors.primaryForeground },
}))
