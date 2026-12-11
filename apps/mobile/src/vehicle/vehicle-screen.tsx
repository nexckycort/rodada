import type { Bike } from '@rodada/core'
import { useRouter } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Skeleton } from '../components/ui/skeleton'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { formatMoney } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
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

const TABS = ['summary', 'documents', 'maintenance', 'expenses'] as const

type Tab = (typeof TABS)[number]

export function VehicleScreen({ bikes }: { bikes: readonly Bike[] }) {
  const styles = useStyles()
  const router = useRouter()
  const [activeId, setActiveId] = useState(bikes[0]?.id ?? '')
  const bike = bikes.find((candidate) => candidate.id === activeId) ?? bikes[0]
  const [tab, setTab] = useState<Tab>('summary')
  if (bike === undefined) return null
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <HeroCard bike={bike} />
      <Button variant='outline' onPress={() => router.push('/bike/[id]')}>
        <ButtonText>{strings.vehicle.editBike}</ButtonText>
      </Button>
      <TabRow value={tab} onChange={setTab} />
      {tab === 'summary' ? <SummaryTab bikeId={bike.id} /> : null}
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
  const colors = useColors()
  const documents = useBikeDocuments(bike.id)
  return (
    <View style={styles.hero}>
      <SymbolView
        name={{ ios: 'motorcycle', android: 'two_wheeler', web: 'two_wheeler' }}
        size={64}
        tintColor={colors.primary}
      />
      <Text style={styles.brand}>{bike.brand ?? ''}</Text>
      <Text style={styles.name}>{bike.name}</Text>
      <View style={styles.metaRow}>
        {documents.data?.plate != null ? (
          <Text style={styles.plate}>{documents.data.plate}</Text>
        ) : null}
        <HealthChip bikeId={bike.id} />
      </View>
    </View>
  )
}

function TabRow({
  value,
  onChange,
}: {
  value: Tab
  onChange: (tab: Tab) => void
}) {
  const styles = useStyles()
  const labels: Record<Tab, string> = {
    summary: strings.vehicle.tabs.summary,
    documents: strings.vehicle.tabs.documents,
    maintenance: strings.vehicle.tabs.maintenance,
    expenses: strings.vehicle.tabs.expenses,
  }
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
            {labels[candidate]}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}

function SummaryTab({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const colors = useColors()
  const today = useToday()
  const documents = useBikeDocuments(bikeId)
  const fines = useBikeFinesSummary(bikeId)
  const stored = usePreferences((state) => state.picoYPlaca[bikeId])
  const status =
    stored !== undefined
      ? picoYPlacaStatus(stored.city, stored.digit, today)
      : null
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{strings.papers.title}</Text>
      <Card>
        <DocumentRow
          name={strings.papers.soat}
          expiresOn={documents.data?.soatExpiresOn ?? null}
        />
        <DocumentRow
          name={strings.papers.inspection}
          expiresOn={documents.data?.inspectionExpiresOn ?? null}
        />
        <SummaryFinesRow
          loaded={fines.data?.checkedAt != null}
          overdueCount={fines.data?.overdueCount ?? 0}
        />
      </Card>
      <Text style={styles.sectionTitle}>
        {strings.vehicle.picoYPlaca.title}
      </Text>
      <Card>
        {stored !== undefined ? (
          <>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>
                {strings.vehicle.picoYPlaca.cities[stored.city]}
              </Text>
              <Text
                style={[
                  styles.rowLabel,
                  {
                    color:
                      status === 'allowed'
                        ? colors.success
                        : colors.destructive,
                  },
                ]}
              >
                {status === 'allowed'
                  ? strings.vehicle.picoYPlaca.canGoOut
                  : strings.vehicle.picoYPlaca.cannotGoOut}
              </Text>
            </View>
            <Text style={styles.hint}>{strings.vehicle.picoYPlaca.source}</Text>
            <Button
              variant='ghost'
              onPress={() => void setPicoYPlaca(bikeId, null)}
            >
              <ButtonText>{strings.vehicle.picoYPlaca.clear}</ButtonText>
            </Button>
          </>
        ) : (
          <PicoYPlacaForm
            bikeId={bikeId}
            plate={documents.data?.plate ?? null}
          />
        )}
      </Card>
    </View>
  )
}

function SummaryFinesRow({
  loaded,
  overdueCount,
}: {
  loaded: boolean
  overdueCount: number
}) {
  const styles = useStyles()
  const colors = useColors()
  const detail = loaded
    ? overdueCount > 0
      ? strings.home.finesOverdue
      : strings.home.finesClean
    : strings.papers.notChecked
  return (
    <View style={styles.row}>
      <SymbolView
        name={{ ios: 'doc.text', android: 'description', web: 'description' }}
        size={17}
        tintColor={colors.foreground}
      />
      <Text style={styles.rowLabel}>{strings.papers.finesTitle}</Text>
      <Text
        style={[
          styles.rowDetail,
          loaded && overdueCount > 0 ? { color: colors.destructive } : null,
        ]}
      >
        {detail}
      </Text>
    </View>
  )
}

function PicoYPlacaForm({
  bikeId,
  plate,
}: {
  bikeId: string
  plate: string | null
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
            void setPicoYPlaca(bikeId, { city, digit: chosenDigit })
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
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  hero: {
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.primarySubtle,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
  },
  brand: { ...font.label, color: colors.mutedForeground },
  name: { ...font.display, color: colors.foreground },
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
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  chipText: { ...font.label, fontSize: 12 },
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
    minHeight: MIN_TOUCH * 0.8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    paddingHorizontal: space.xs,
  },
  tabSelected: { backgroundColor: colors.primary },
  tabLabel: { ...font.label, color: colors.mutedForeground },
  tabLabelSelected: {
    ...font.label,
    color: colors.primaryForeground,
    fontWeight: '700',
  },
  section: { gap: space.md },
  sectionTitle: { ...font.heading, color: colors.foreground },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: MIN_TOUCH * 0.9,
  },
  rowLabel: { ...font.body, color: colors.foreground },
  rowDetail: { ...font.label, color: colors.mutedForeground },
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
    minHeight: MIN_TOUCH / 1.5,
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
