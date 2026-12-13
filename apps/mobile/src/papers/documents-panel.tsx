import { SymbolView } from 'expo-symbols'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { formatNumber } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { BottomModal } from './bottom-modal'
import { FinesSheet } from './fines-sheet'
import {
  daysUntil,
  documentStatus,
  formatCheckedAt,
  formatDay,
} from './legal-status'
import { useBikeDocuments, useBikeFinesSummary } from './queries'
import { RefreshSheet } from './refresh-sheet'
import { useToday } from './use-today'

export function BikePapers({ bikeId }: { bikeId: string }) {
  const styles = useStyles()
  const { data, isPending, isError, refetch } = useBikeDocuments(bikeId)
  const fines = useBikeFinesSummary(bikeId)
  const [openRefresh, setOpenRefresh] = useState(false)
  const [openFines, setOpenFines] = useState(false)
  const checkedAt = data?.checkedAt ?? null

  return (
    <View style={styles.papers}>
      {isPending ? (
        <View style={styles.list}>
          <Skeleton height={54} rounded='md' />
          <Skeleton height={54} rounded='md' />
        </View>
      ) : isError ? (
        <Pressable accessibilityRole='button' onPress={() => void refetch()}>
          <Text style={styles.error}>{strings.papers.loadError}</Text>
        </Pressable>
      ) : (
        <View style={styles.list}>
          <DocumentRow
            name={strings.papers.soat}
            expiresOn={data.soatExpiresOn}
          />
          <DocumentRow
            name={strings.papers.inspection}
            expiresOn={data.inspectionExpiresOn}
          />
        </View>
      )}
      {fines.data?.checkedAt != null ? (
        <FinesLine
          count={fines.data.count}
          overdueCount={fines.data.overdueCount}
          overdueTotal={fines.data.overdueTotal}
          onPress={() => setOpenFines(true)}
        />
      ) : null}
      <View style={styles.footer}>
        <Text style={styles.updated}>
          {checkedAt !== null
            ? `${strings.papers.lastUpdated}: ${formatCheckedAt(checkedAt, locale)}`
            : strings.papers.notChecked}
        </Text>
        <Button
          size='sm'
          variant='outline'
          onPress={() => setOpenRefresh(true)}
        >
          <ButtonText>{strings.papers.update}</ButtonText>
        </Button>
      </View>
      <BottomModal open={openRefresh} onClose={() => setOpenRefresh(false)}>
        <RefreshSheet
          bikeId={bikeId}
          stored={data}
          onDone={() => setOpenRefresh(false)}
        />
      </BottomModal>
      <BottomModal open={openFines} onClose={() => setOpenFines(false)}>
        <FinesSheet bikeId={bikeId} />
      </BottomModal>
    </View>
  )
}

export function DocumentRow({
  name,
  expiresOn,
}: {
  name: string
  expiresOn: string | null
}) {
  const styles = useStyles()
  const colors = useColors()
  const today = useToday()
  const soat = name === strings.papers.soat
  const status = documentStatus(expiresOn, today)
  const tint =
    status === 'expired'
      ? colors.destructive
      : status === 'expiring'
        ? colors.warning
        : colors.success
  const days = expiresOn === null ? null : daysUntil(expiresOn, today)
  return (
    <View style={styles.row}>
      <View style={styles.iconTile}>
        <SymbolView
          name={
            soat
              ? ({
                  ios: 'checkmark.shield',
                  android: 'verified_user',
                  web: 'verified_user',
                } as const)
              : ({
                  ios: 'wrench.and.screwdriver',
                  android: 'build',
                  web: 'build',
                } as const)
          }
          size={25}
          tintColor={colors.foreground}
        />
      </View>
      <View style={styles.documentBody}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.meta}>
          {expiresOn === null
            ? strings.papers.statusNone
            : `${strings.papers.expiresOn} ${formatDay(expiresOn, locale)}`}
        </Text>
      </View>
      <View style={styles.status}>
        {days !== null ? (
          <Text style={styles.days}>
            {formatNumber(Math.abs(days), locale)} {strings.papers.days}
          </Text>
        ) : null}
        {status === null ? null : (
          <View style={[styles.chip, { borderColor: tint }]}>
            <Text style={[styles.chipText, { color: tint }]}>
              {status === 'expired'
                ? strings.papers.expired
                : days !== null && days > 0
                  ? strings.papers.valid
                  : strings.papers.today}
            </Text>
          </View>
        )}
      </View>
    </View>
  )
}

function FinesLine({
  count,
  overdueCount,
  overdueTotal,
  onPress,
}: {
  count: number
  overdueCount: number
  overdueTotal: number
  onPress: () => void
}) {
  const styles = useStyles()
  const colors = useColors()
  const overdue =
    overdueCount > 0
      ? `${formatNumber(overdueCount, locale)} ${overdueCount === 1 ? strings.papers.overdueOne : strings.papers.overdue} ${strings.papers.byTotal} ${formatNumber(overdueTotal, locale)}`
      : `${formatNumber(count, locale)} ${count === 1 ? strings.papers.fine : strings.papers.fines}`
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={strings.papers.finesTitle}
      android_ripple={{ color: colors.pressed }}
      onPress={onPress}
      style={styles.row}
    >
      <SymbolView
        name={
          {
            ios: 'exclamationmark.triangle',
            android: 'warning',
            web: 'warning',
          } as const
        }
        size={18}
        tintColor={
          overdueCount > 0 ? colors.destructive : colors.mutedForeground
        }
      />
      <Text style={styles.name}>{strings.papers.finesTitle}</Text>
      <View style={styles.status}>
        <Text
          style={[
            styles.meta,
            overdueCount > 0 ? { color: colors.destructive } : null,
          ]}
        >
          {overdue}
        </Text>
      </View>
    </Pressable>
  )
}

const useStyles = createStyles((colors) => ({
  papers: {
    gap: space.sm,
  },
  list: { gap: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: Math.max(MIN_TOUCH, 68),
    padding: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  documentBody: { flex: 1, gap: 2 },
  days: { ...font.heading, color: colors.foreground },
  name: {
    ...font.body,
    fontWeight: '700',
    color: colors.foreground,
    flexShrink: 1,
  },
  meta: {
    ...font.label,
    fontWeight: '400',
    fontSize: 11,
    color: colors.mutedForeground,
  },
  status: { alignItems: 'flex-end', gap: 2, marginLeft: 'auto' },
  chip: {
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
  },
  chipText: { ...font.label, fontSize: 12 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  updated: { ...font.label, color: colors.mutedForeground, flexShrink: 1 },
  error: { ...font.body, color: colors.mutedForeground },
}))
