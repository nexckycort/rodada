import { Text, View } from 'react-native'
import { StatTile } from '../components/ui/stat-tile'
import { font, space } from '../components/ui/tokens'
import { formatDuration } from '../i18n/format'
import { strings } from '../i18n/strings'
import { planNotes } from '../plan/plan-text'
import { useFormat } from '../settings/use-format'
import { createStyles } from '../theme/use-theme'
import type { RoutePlan } from './route-row'

export function PlanTiles({
  plan,
}: {
  plan: Pick<RoutePlan, 'durationS' | 'bends'>
}) {
  return (
    <>
      <StatTile
        label={strings.plan.time}
        value={formatDuration(Math.round(plan.durationS / 60) * 60)}
      />
      <StatTile label={strings.plan.bends} value={String(plan.bends)} />
    </>
  )
}

export function PlanNotes({ plan }: { plan: Parameters<typeof planNotes>[0] }) {
  const styles = useStyles()
  const { distance } = useFormat()
  return (
    <View style={styles.notes}>
      {planNotes(plan, strings.plan.notes, distance).map((note) => (
        <Text key={note} style={styles.note}>
          {`• ${note}`}
        </Text>
      ))}
      <Text style={styles.attribution}>{strings.plan.attribution}</Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  notes: { gap: space.xs },
  note: { ...font.label, fontWeight: '500', color: colors.foreground },
  attribution: {
    ...font.label,
    fontWeight: '500',
    color: colors.mutedForeground,
  },
}))
