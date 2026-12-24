import type { Bike } from '@rodada/core'
import { useRouter } from 'expo-router'
import { openBrowserAsync } from 'expo-web-browser'
import { Text } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { ListGroup, ListRow, RowChevron } from '../components/ui/list-row'
import { Section, SectionHeader } from '../components/ui/section'
import { font } from '../components/ui/tokens'
import { locale, region, strings } from '../i18n/strings'
import { formatDay } from '../papers/legal-status'
import { createStyles } from '../theme/use-theme'
import { DocumentRow } from './document-row'
import { currentDocuments, requiredDocuments } from './documents'
import { costIcon, documentIcon } from './icons'
import { documentLabel } from './labels'
import type { Garage } from './records'
import { useShowMore } from './show-more'

export function DocumentsTab({ bike, garage }: { bike: Bike; garage: Garage }) {
  const styles = useStyles()
  const { push } = useRouter()
  const current = currentDocuments(garage.documents)
  const missing = requiredDocuments(region).filter((kind) =>
    current.every((document) => document.data.kind !== kind)
  )
  const currentIds = new Set(current.map((document) => document.id))
  const previous = garage.documents.filter(
    (document) => !currentIds.has(document.id)
  )
  const history = useShowMore(previous)
  return (
    <>
      <Button
        onPress={() =>
          push({ pathname: '/garage/document', params: { bikeId: bike.id } })
        }
      >
        <ButtonIcon name={{ ios: 'plus', android: 'add', web: 'add' }} />
        <ButtonText>{strings.garage.documents.add}</ButtonText>
      </Button>
      <ListGroup>
        {current.map((document) => (
          <DocumentRow key={document.id} bikeId={bike.id} document={document} />
        ))}
        {missing.map((kind) => (
          <ListRow
            key={kind}
            icon={documentIcon(kind)}
            title={documentLabel(kind)}
            meta={strings.garage.documents.addDate}
            onPress={() =>
              push({
                pathname: '/garage/document',
                params: { bikeId: bike.id, kind },
              })
            }
          >
            <RowChevron />
          </ListRow>
        ))}
      </ListGroup>
      <Text style={styles.hint}>{strings.garage.documents.hint}</Text>
      {region === 'CO' ? <OfficialLookups /> : null}
      {previous.length === 0 ? null : (
        <Section>
          <SectionHeader title={strings.garage.documents.history} />
          <ListGroup>
            {history.visible.map(({ id, data }) => (
              <ListRow
                key={id}
                icon={documentIcon(data.kind)}
                title={documentLabel(data.kind, data.name)}
                meta={`${strings.garage.documents.expired} ${formatDay(data.expiresOn, locale)}`}
                onPress={() =>
                  push({
                    pathname: '/garage/document',
                    params: { bikeId: bike.id, id },
                  })
                }
              />
            ))}
          </ListGroup>
          {history.more}
        </Section>
      )}
    </>
  )
}

const LOOKUPS = [
  {
    title: strings.garage.documents.runt,
    icon: documentIcon('soat'),
    url: 'https://www.runt.gov.co/consultaCiudadana',
  },
  {
    title: strings.garage.documents.simit,
    icon: costIcon('fine'),
    url: 'https://www.fcm.org.co/simit/#/estado-cuenta',
  },
]

function OfficialLookups() {
  const styles = useStyles()
  return (
    <Section>
      <SectionHeader title={strings.garage.documents.official} />
      <Text style={styles.hint}>{strings.garage.documents.officialHint}</Text>
      <ListGroup>
        {LOOKUPS.map((lookup) => (
          <ListRow
            key={lookup.url}
            icon={lookup.icon}
            title={lookup.title}
            onPress={() => void openBrowserAsync(lookup.url)}
          >
            <RowChevron />
          </ListRow>
        ))}
      </ListGroup>
    </Section>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
