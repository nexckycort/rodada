import { Alert, Text, View } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ListGroup, ListRow } from '../components/ui/list-row'
import { ScrollScreen } from '../components/ui/screen'
import { Section, SectionHeader } from '../components/ui/section'
import { Skeleton } from '../components/ui/skeleton'
import { font, radius } from '../components/ui/tokens'
import { formatNumber } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import type { MapArea } from './areas'
import {
  useDeleteArea,
  useDownloadHere,
  useMapAreas,
  useResumeArea,
} from './queries'

const BYTES_PER_MB = 1_000_000

export function OfflineMapsScreen() {
  return (
    <ScrollScreen edges='bottom'>
      <DownloadCard />
      <SavedAreas />
    </ScrollScreen>
  )
}

function DownloadCard() {
  const styles = useStyles()
  const { mutate, isPending } = useDownloadHere()
  return (
    <Card>
      <CardTitle>{strings.offlineMaps.download}</CardTitle>
      <Text style={styles.body}>{strings.offlineMaps.hint}</Text>
      <Button
        size='lg'
        disabled={isPending}
        onPress={() =>
          mutate(undefined, {
            onError: () => Alert.alert(strings.offlineMaps.error),
          })
        }
      >
        {isPending ? (
          <ButtonSpinner />
        ) : (
          <ButtonIcon
            name={{
              ios: 'arrow.down.circle',
              android: 'download',
              web: 'download',
            }}
          />
        )}
        <ButtonText>{strings.offlineMaps.downloadHere}</ButtonText>
      </Button>
    </Card>
  )
}

function SavedAreas() {
  const styles = useStyles()
  const areas = useMapAreas()
  if (areas.isPending) return <Skeleton height={68} rounded='lg' />
  return (
    <Section>
      <SectionHeader title={strings.offlineMaps.saved} />
      {areas.data === undefined || areas.data.length === 0 ? (
        <Text style={styles.muted}>{strings.offlineMaps.empty}</Text>
      ) : (
        <ListGroup>
          {areas.data.map((area) => (
            <AreaRow key={area.id} area={area} />
          ))}
        </ListGroup>
      )}
    </Section>
  )
}

function AreaRow({ area }: { area: MapArea }) {
  const remove = useDeleteArea()
  const resume = useResumeArea()
  const confirmDelete = () =>
    Alert.alert(strings.offlineMaps.deleteTitle(area.name), undefined, [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: strings.common.delete,
        style: 'destructive',
        onPress: () => remove.mutate(area.id),
      },
    ])
  return (
    <ListRow
      icon={{ ios: 'map', android: 'map', web: 'map' }}
      title={area.name}
      meta={areaText(area)}
      below={
        area.status === 'ready' ? null : <Progress value={area.progress} />
      }
    >
      {area.status === 'paused' ? (
        <Button
          size='sm'
          variant='secondary'
          disabled={resume.isPending}
          onPress={() => resume.mutate(area.id)}
        >
          <ButtonText>{strings.offlineMaps.resume}</ButtonText>
        </Button>
      ) : null}
      <Button
        size='icon'
        variant='ghost'
        disabled={remove.isPending}
        accessibilityLabel={strings.offlineMaps.deleteTitle(area.name)}
        onPress={confirmDelete}
      >
        <ButtonIcon name={{ ios: 'trash', android: 'delete', web: 'delete' }} />
      </Button>
    </ListRow>
  )
}

function Progress({ value }: { value: number }) {
  const styles = useStyles()
  return (
    <View
      accessibilityRole='progressbar'
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={styles.track}
    >
      <View style={[styles.fill, { width: `${value * 100}%` }]} />
    </View>
  )
}

const areaText = (area: MapArea) => {
  const size = `${formatNumber(area.bytes / BYTES_PER_MB, locale)} MB`
  return strings.offlineMaps.status[area.status](
    size,
    Math.floor(area.progress * 100)
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
  muted: { ...font.label, color: colors.mutedForeground },
  track: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.muted,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.primary },
}))
