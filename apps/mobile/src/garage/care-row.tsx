import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { ListRow } from '../components/ui/list-row'
import { radius } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import type { CareItem, CareStatus } from './care-plan'
import { dueText } from './due-text'
import { serviceIcon } from './icons'
import { serviceLabel } from './labels'
import { type BadgeTone, useToneColor } from './status-badge'

const TONES: Record<CareStatus, BadgeTone> = {
  due: 'expired',
  soon: 'warning',
  ok: 'ok',
  unknown: 'ok',
}

export function CareRow({ bikeId, item }: { bikeId: string; item: CareItem }) {
  const { push } = useRouter()
  return (
    <ListRow
      icon={serviceIcon(item.kind)}
      title={serviceLabel(item.kind, item.name)}
      meta={dueText(item)}
      onPress={() =>
        push({
          pathname: '/garage/plan',
          params: { bikeId, kind: item.kind },
        })
      }
      below={
        item.status === 'unknown' ? null : (
          <ProgressBar tone={TONES[item.status]} progress={item.progress} />
        )
      }
    >
      <Button
        size='sm'
        variant={item.status === 'due' ? 'default' : 'secondary'}
        onPress={() =>
          push({
            pathname: '/garage/service',
            params: { bikeId, kind: item.kind },
          })
        }
      >
        <ButtonText>
          {item.status === 'unknown'
            ? strings.garage.add
            : strings.garage.care.done}
        </ButtonText>
      </Button>
    </ListRow>
  )
}

function ProgressBar({
  tone,
  progress,
}: {
  tone: BadgeTone
  progress: number
}) {
  const styles = useStyles()
  const tint = useToneColor(tone)
  return (
    <View style={styles.track}>
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(Math.min(1, progress) * 100)}%`,
            backgroundColor: tint,
          },
        ]}
      />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  track: {
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.muted,
    overflow: 'hidden',
  },
  fill: { height: 5, borderRadius: radius.full },
}))
