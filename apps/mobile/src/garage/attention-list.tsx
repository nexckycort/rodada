import type { Bike } from '@rodada/core'
import { useRouter } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Text, View } from 'react-native'
import { Card } from '../components/ui/card'
import { ListGroup, ListRow, RowChevron } from '../components/ui/list-row'
import { font, space } from '../components/ui/tokens'
import { region, strings } from '../i18n/strings'
import { useToday } from '../papers/use-today'
import { createStyles, useColors } from '../theme/use-theme'
import { type AttentionItem, bikeAttention, nextCare } from './attention'
import { CareRow } from './care-row'
import { DocumentRow } from './document-row'
import { documentIcon } from './icons'
import { documentLabel } from './labels'
import type { Garage } from './records'

const UPCOMING = 2

export function AttentionList({
  bike,
  garage,
  limit,
}: {
  bike: Bike
  garage: Garage
  limit: number
}) {
  const today = useToday()
  const { items } = bikeAttention(bike, garage, today, region)
  const upcoming = nextCare(bike, garage, today).slice(
    0,
    Math.min(UPCOMING, Math.max(0, limit - items.length))
  )
  return (
    <>
      {items.length === 0 ? <AllGood /> : null}
      {items.length + upcoming.length === 0 ? null : (
        <ListGroup>
          {items.slice(0, limit).map((entry) => (
            <AttentionRow key={keyOf(entry)} bikeId={bike.id} entry={entry} />
          ))}
          {upcoming.map((item) => (
            <CareRow key={item.kind} bikeId={bike.id} item={item} />
          ))}
        </ListGroup>
      )}
    </>
  )
}

const keyOf = (entry: AttentionItem) => {
  if (entry.type === 'care') return `care:${entry.item.kind}`
  return entry.type === 'document' ? entry.document.id : `missing:${entry.kind}`
}

function AttentionRow({
  bikeId,
  entry,
}: {
  bikeId: string
  entry: AttentionItem
}) {
  const { push } = useRouter()
  if (entry.type === 'care')
    return <CareRow bikeId={bikeId} item={entry.item} />
  if (entry.type === 'document')
    return <DocumentRow bikeId={bikeId} document={entry.document} />
  return (
    <ListRow
      icon={documentIcon(entry.kind)}
      title={documentLabel(entry.kind)}
      meta={strings.garage.documents.addDate}
      onPress={() =>
        push({
          pathname: '/garage/document',
          params: { bikeId, kind: entry.kind },
        })
      }
    >
      <RowChevron />
    </ListRow>
  )
}

function AllGood() {
  const styles = useStyles()
  const colors = useColors()
  return (
    <Card>
      <View style={styles.good}>
        <SymbolView
          name={{
            ios: 'checkmark.circle.fill',
            android: 'check_circle',
            web: 'check_circle',
          }}
          size={24}
          tintColor={colors.success}
        />
        <Text style={styles.goodText}>{strings.garage.allGood}</Text>
      </View>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  good: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  goodText: { ...font.body, color: colors.foreground, flex: 1 },
}))
