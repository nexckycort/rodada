import { useMutation } from '@tanstack/react-query'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { Button, ButtonIcon, ButtonSpinner } from '../components/ui/button'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useFormat } from '../settings/use-format'
import { createStyles } from '../theme/use-theme'
import { removeRider } from './group-store'
import { RiderAvatar } from './rider-pin'
import type { RosterRow } from './roster'
import { riderStatusText } from './status-text'
import { useOrganizes } from './use-organizes'

export function RiderRow({ row }: { row: RosterRow }) {
  const styles = useStyles()
  const { distance } = useFormat()
  const organizes = useOrganizes()
  const title = row.organizer
    ? `${row.name} · ${strings.groups.organizer}`
    : row.name
  const meta = [
    riderStatusText(row),
    row.distanceM === null
      ? null
      : strings.groups.away(distance(row.distanceM)),
  ]
    .filter((part) => part !== null)
    .join(' · ')
  return (
    <View style={styles.row}>
      <View
        accessible
        accessibilityLabel={`${title}. ${meta}`}
        style={styles.who}
      >
        <RiderAvatar initials={row.initials} />
        <View style={styles.text}>
          <Text numberOfLines={2} style={styles.name}>
            {title}
          </Text>
          <Text style={[styles.meta, styles[row.status.kind]]}>{meta}</Text>
        </View>
      </View>
      {organizes ? <RemoveButton id={row.id} name={row.name} /> : null}
    </View>
  )
}

function RemoveButton({ id, name }: { id: string; name: string }) {
  const { mutate, isPending } = useMutation({
    networkMode: 'always',
    mutationFn: () => removeRider(id),
    onError: () => Alert.alert(strings.groups.removeError),
  })
  return (
    <Button
      size='icon'
      variant='ghost'
      disabled={isPending}
      accessibilityLabel={strings.groups.remove(name)}
      onPress={() =>
        Alert.alert(
          strings.groups.removeTitle(name),
          strings.groups.removeBody,
          [
            { text: strings.common.cancel, style: 'cancel' },
            {
              text: strings.groups.removeConfirm,
              style: 'destructive',
              onPress: () => mutate(),
            },
          ]
        )
      }
    >
      {isPending ? (
        <ButtonSpinner />
      ) : (
        <ButtonIcon
          name={{
            ios: 'person.badge.minus',
            android: 'person_remove',
            web: 'person_remove',
          }}
        />
      )}
    </Button>
  )
}

const useStyles = createStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 68,
    padding: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1, gap: 2 },
  name: { ...font.body, fontWeight: '700', color: colors.foreground },
  meta: { ...font.label, color: colors.mutedForeground },
  riding: { color: colors.success },
  stopped: { color: colors.warning },
  lost: { color: colors.warning },
  hidden: { color: colors.mutedForeground },
}))
