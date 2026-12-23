import type { MaintenanceKind, MaintenanceRecord } from '@rodada/contracts'
import type { Bike } from '@rodada/core'
import { randomUUID } from 'expo-crypto'
import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { useState } from 'react'
import { Alert, Pressable, Text, TextInput, View } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { formatNumber, parseDecimal } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { BottomModal } from '../papers/bottom-modal'
import { formatDay } from '../papers/legal-status'
import { useToday } from '../papers/use-today'
import { createStyles, useColors } from '../theme/use-theme'
import {
  useDeleteMaintenance,
  useMaintenance,
  useSaveMaintenance,
} from './queries'
import { forecastServices } from './service-intervals'

const SERVICE_ICONS = {
  oil: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
  chain: { ios: 'link', android: 'link', web: 'link' },
  'general-inspection': {
    ios: 'wrench.and.screwdriver',
    android: 'build',
    web: 'build',
  },
  tires: { ios: 'circle', android: 'trip_origin', web: 'trip_origin' },
  battery: { ios: 'battery.100', android: 'battery_full', web: 'battery_full' },
  'vehicle-tax': {
    ios: 'doc.text',
    android: 'description',
    web: 'description',
  },
  other: { ios: 'wrench.and.screwdriver', android: 'build', web: 'build' },
} satisfies Record<string, SymbolViewProps['name']>

const iconOf = (kind: string): SymbolViewProps['name'] =>
  (SERVICE_ICONS as Record<string, SymbolViewProps['name'] | undefined>)[
    kind
  ] ?? SERVICE_ICONS.other

export function MaintenanceScreen({ bike }: { bike: Bike }) {
  const styles = useStyles()
  const colors = useColors()
  const today = useToday()
  const { data, isPending, isError } = useMaintenance(bike.id)
  const [openForm, setOpenForm] = useState(false)
  const records = data?.data ?? []

  return (
    <View style={styles.list}>
      <Text style={styles.sectionTitle}>
        {strings.vehicle.maintenance.upcoming}
      </Text>
      {isPending ? (
        <View style={styles.list}>
          <Skeleton height={92} rounded='lg' />
          <Skeleton height={64} rounded='lg' />
          <Skeleton height={64} rounded='lg' />
        </View>
      ) : isError ? (
        <Text style={styles.hint}>{strings.common.loadError}</Text>
      ) : records.length === 0 ? (
        <Text style={styles.hint}>{strings.vehicle.maintenance.empty}</Text>
      ) : (
        forecastServices(records, bike.odometerKm).map((service) => (
          <View
            key={service.kind}
            style={[
              styles.serviceCard,
              service.kind === 'oil' ? styles.featured : null,
            ]}
          >
            <View style={styles.iconTile}>
              <SymbolView
                name={iconOf(service.kind)}
                size={26}
                tintColor={colors.foreground}
              />
            </View>
            <View style={styles.serviceBody}>
              <Text style={styles.serviceName}>{kindLabel(service.kind)}</Text>
              {service.dueInKm !== null ? (
                <>
                  <Text style={styles.serviceMeta}>
                    {service.dueInKm > 0
                      ? `${strings.vehicle.maintenance.inPrefix} ${formatNumber(service.dueInKm, locale)} ${strings.vehicle.maintenance.kmUnit}`
                      : `${strings.vehicle.maintenance.overduePrefix} ${formatNumber(-service.dueInKm, locale)} ${strings.vehicle.maintenance.kmUnit}`}
                  </Text>
                  {service.kind === 'oil' ? (
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          {
                            width: `${Math.round((service.progress ?? 0) * 100)}%`,
                          },
                        ]}
                      />
                    </View>
                  ) : null}
                  {service.kind === 'oil' && service.dueInKm !== null ? (
                    <Text style={styles.progressMeta}>
                      {formatNumber(bike.odometerKm, locale)} /{' '}
                      {formatNumber(bike.odometerKm + service.dueInKm, locale)}{' '}
                      km
                    </Text>
                  ) : null}
                </>
              ) : service.dueOn !== null ? (
                <Text style={styles.serviceMeta}>
                  {service.dueOn.getTime() > today.getTime()
                    ? `${strings.vehicle.maintenance.inPrefix} ${monthsUntil(service.dueOn, today)}`
                    : strings.papers.expired}
                </Text>
              ) : null}
            </View>
          </View>
        ))
      )}
      <Text style={styles.sectionTitle}>
        {strings.vehicle.maintenance.history}
      </Text>
      {isPending ? null : records.length === 0 ? (
        <Text style={styles.hint}>{strings.vehicle.maintenance.noRecords}</Text>
      ) : (
        records.map((entry) => (
          <RecordRow key={entry.id} entry={entry} bike={bike} />
        ))
      )}
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={strings.vehicle.maintenance.add}
        android_ripple={{ color: colors.pressed }}
        onPress={() => setOpenForm(true)}
        style={styles.fab}
      >
        <SymbolView
          name={{ ios: 'plus', android: 'add', web: 'add' }}
          size={24}
          tintColor={colors.primaryForeground}
        />
      </Pressable>
      <BottomModal open={openForm} onClose={() => setOpenForm(false)}>
        <ServiceForm bike={bike} onDone={() => setOpenForm(false)} />
      </BottomModal>
    </View>
  )
}

const KINDS: readonly MaintenanceKind[] = [
  'oil',
  'chain',
  'general-inspection',
  'tires',
  'battery',
  'vehicle-tax',
  'other',
]

const kindLabel = (kind: MaintenanceKind) =>
  strings.vehicle.maintenance.kinds[kind]

function RecordRow({ entry, bike }: { entry: MaintenanceRecord; bike: Bike }) {
  const styles = useStyles()
  const colors = useColors()
  const remove = useDeleteMaintenance()
  const confirm = () =>
    Alert.alert(strings.vehicle.maintenance.deleteTitle, undefined, [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: strings.common.delete,
        style: 'destructive',
        onPress: () =>
          remove.mutate({ params: { bikeId: bike.id, id: entry.id } }),
      },
    ])
  return (
    <View style={styles.row}>
      <View style={styles.iconTile}>
        <SymbolView
          name={iconOf(entry.kind)}
          size={24}
          tintColor={colors.foreground}
        />
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle}>{kindLabel(entry.kind)}</Text>
        <Text style={styles.rowMeta}>
          {[
            formatDay(
              new Date(entry.performedAt).toISOString().slice(0, 10),
              locale
            ),
            entry.odometerKm !== null
              ? `${formatNumber(entry.odometerKm, locale)} km`
              : null,
            entry.note,
          ]
            .filter((part) => part !== null && part !== '')
            .join(' · ')}
        </Text>
      </View>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={strings.vehicle.maintenance.delete}
        onPress={confirm}
        hitSlop={12}
      >
        <SymbolView
          name={{ ios: 'trash', android: 'delete', web: 'delete' }}
          size={18}
          tintColor={colors.mutedForeground}
        />
      </Pressable>
    </View>
  )
}

function ServiceForm({ bike, onDone }: { bike: Bike; onDone: () => void }) {
  const styles = useStyles()
  const colors = useColors()
  const save = useSaveMaintenance()
  const [kind, setKind] =
    useState<keyof typeof strings.vehicle.maintenance.kinds>('oil')
  const [date, setDate] = useState(() => todayIso())
  const [odometer, setOdometer] = useState(String(Math.round(bike.odometerKm)))
  const [note, setNote] = useState('')
  const performedAt = Date.parse(`${date}T12:00:00`)
  const odometerKm = parseDecimal(odometer)
  const ready =
    date.length === 10 && !Number.isNaN(performedAt) && odometerKm !== null

  return (
    <>
      <Text style={styles.sheetTitle}>
        {strings.vehicle.maintenance.editTitle}
      </Text>
      <Text style={styles.label}>{strings.vehicle.maintenance.kind}</Text>
      <View style={styles.kindWrap}>
        {KINDS.map((candidate) => (
          <Pressable
            key={candidate}
            accessibilityRole='radio'
            accessibilityState={{ checked: candidate === kind }}
            onPress={() => setKind(candidate)}
            style={[
              styles.kindChip,
              candidate === kind ? styles.kindSelected : null,
            ]}
          >
            <Text
              style={[
                styles.kindLabel,
                candidate === kind ? styles.kindLabelSelected : null,
              ]}
            >
              {strings.vehicle.maintenance.kinds[candidate]}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>{strings.vehicle.maintenance.date}</Text>
      <TextInput
        style={styles.input}
        placeholder='2026-12-11'
        placeholderTextColor={colors.mutedForeground}
        value={date}
        onChangeText={setDate}
        autoCapitalize='none'
        keyboardType='numbers-and-punctuation'
      />
      <Text style={styles.label}>{strings.vehicle.maintenance.odometer}</Text>
      <TextInput
        style={styles.input}
        placeholder='12400'
        placeholderTextColor={colors.mutedForeground}
        value={odometer}
        onChangeText={setOdometer}
        keyboardType='decimal-pad'
      />
      <Text style={styles.label}>{strings.vehicle.maintenance.note}</Text>
      <TextInput
        style={styles.input}
        value={note}
        onChangeText={setNote}
        multiline
      />
      <Button
        size='lg'
        disabled={!ready || save.isPending}
        onPress={() =>
          save.mutate(
            {
              params: { bikeId: bike.id, id: randomUUID() },
              payload: {
                kind,
                performedAt,
                odometerKm,
                note: note.trim() === '' ? null : note.trim(),
              },
            },
            { onSuccess: onDone }
          )
        }
      >
        {save.isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.common.save}</ButtonText>
      </Button>
    </>
  )
}

const todayIso = () => new Date().toISOString().slice(0, 10)

const monthsUntil = (due: Date, today: Date) => {
  const months =
    (due.getFullYear() - today.getFullYear()) * 12 +
    due.getMonth() -
    today.getMonth()
  return `${formatNumber(months, locale)} ${months === 1 ? strings.vehicle.maintenance.month : strings.vehicle.maintenance.months}`
}

const useStyles = createStyles((colors) => ({
  list: { flexGrow: 1, gap: space.sm, paddingBottom: 88, minHeight: 380 },
  hint: { ...font.label, color: colors.mutedForeground },
  sectionTitle: {
    ...font.heading,
    color: colors.foreground,
    marginTop: space.sm,
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
  },
  featured: { backgroundColor: colors.primarySubtle },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressMeta: {
    ...font.label,
    fontSize: 10,
    color: colors.mutedForeground,
    textAlign: 'right',
  },
  serviceBody: { flex: 1, gap: space.xs },
  serviceName: { ...font.body, fontWeight: '700', color: colors.foreground },
  serviceMeta: { ...font.label, color: colors.mutedForeground },
  track: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.muted,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: MIN_TOUCH,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { ...font.body, fontWeight: '700', color: colors.foreground },
  rowMeta: { ...font.label, color: colors.mutedForeground },
  fab: {
    position: 'absolute',
    bottom: space.md,
    right: space.xs,
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: `0 3px 8px ${colors.shadow}`,
  },
  sheetTitle: { ...font.heading, color: colors.foreground },
  label: { ...font.label, color: colors.mutedForeground },
  kindWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  kindChip: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
  },
  kindSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  kindLabel: { ...font.label, color: colors.foreground },
  kindLabelSelected: { color: colors.primaryForeground },
  input: {
    ...font.body,
    color: colors.foreground,
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
}))
