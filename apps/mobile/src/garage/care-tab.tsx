import type { Bike } from '@rodada/core'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Alert, Text } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { ListGroup, ListRow, RowValue } from '../components/ui/list-row'
import { Section, SectionAction, SectionHeader } from '../components/ui/section'
import { font } from '../components/ui/tokens'
import { formatMoney } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { formatDay } from '../papers/legal-status'
import { useToday } from '../papers/use-today'
import { createStyles } from '../theme/use-theme'
import { careIntervals, carePlan } from './care-plan'
import { CareRow } from './care-row'
import { isoDay } from './days'
import { intervalText, kmText } from './due-text'
import { serviceIcon } from './icons'
import { serviceLabel } from './labels'
import type { Garage, Service } from './records'
import { shareHistory } from './share-history'
import { useShowMore } from './show-more'

export function CareTab({ bike, garage }: { bike: Bike; garage: Garage }) {
  const { push } = useRouter()
  const today = useToday()
  const items = carePlan(garage, bike.odometerKm, today)
  const paused = careIntervals(garage.plans).filter((plan) => !plan.enabled)
  return (
    <>
      <Button
        onPress={() =>
          push({ pathname: '/garage/service', params: { bikeId: bike.id } })
        }
      >
        <ButtonIcon name={{ ios: 'plus', android: 'add', web: 'add' }} />
        <ButtonText>{strings.garage.care.addService}</ButtonText>
      </Button>
      <Section>
        <SectionHeader title={strings.garage.care.plan}>
          <SectionAction
            label={strings.garage.care.newPlan}
            onPress={() =>
              push({ pathname: '/garage/plan', params: { bikeId: bike.id } })
            }
          />
        </SectionHeader>
        <ListGroup>
          {items.map((item) => (
            <CareRow key={item.kind} bikeId={bike.id} item={item} />
          ))}
        </ListGroup>
      </Section>
      <ServiceHistory
        bikeId={bike.id}
        garage={garage}
        services={garage.services}
      />
      {garage.services.length === 0 ? null : (
        <ShareHistoryButton bike={bike} garage={garage} />
      )}
      {paused.length === 0 ? null : (
        <Section>
          <SectionHeader title={strings.garage.care.paused} />
          <ListGroup>
            {paused.map((plan) => (
              <ListRow
                key={plan.kind}
                icon={serviceIcon(plan.kind)}
                title={serviceLabel(plan.kind, plan.name)}
                meta={intervalText(plan)}
                onPress={() =>
                  push({
                    pathname: '/garage/plan',
                    params: { bikeId: bike.id, kind: plan.kind },
                  })
                }
              />
            ))}
          </ListGroup>
        </Section>
      )}
    </>
  )
}

function ServiceHistory({
  bikeId,
  garage,
  services,
}: {
  bikeId: string
  garage: Garage
  services: readonly Service[]
}) {
  const styles = useStyles()
  const { push } = useRouter()
  const { visible, more } = useShowMore(services)
  const names = new Map(
    garage.plans.map((plan) => [plan.data.kind, plan.data.name] as const)
  )
  return (
    <Section>
      <SectionHeader title={strings.garage.care.history} />
      {services.length === 0 ? (
        <Text style={styles.hint}>{strings.garage.care.empty}</Text>
      ) : (
        <ListGroup>
          {visible.map(({ id, data }) => (
            <ListRow
              key={id}
              icon={serviceIcon(data.kind)}
              title={serviceLabel(data.kind, names.get(data.kind))}
              meta={[
                formatDay(isoDay(new Date(data.performedAt)), locale),
                data.odometerKm === null ? null : kmText(data.odometerKm),
                data.workshop,
                data.note,
              ]
                .filter(Boolean)
                .join(' · ')}
              onPress={() =>
                push({ pathname: '/garage/service', params: { bikeId, id } })
              }
            >
              {data.cost ? (
                <RowValue>{formatMoney(data.cost, locale)}</RowValue>
              ) : null}
            </ListRow>
          ))}
        </ListGroup>
      )}
      {more}
    </Section>
  )
}

function ShareHistoryButton({ bike, garage }: { bike: Bike; garage: Garage }) {
  const { mutate, isPending } = useMutation({
    mutationFn: () => shareHistory(bike, garage),
    onError: () => Alert.alert(strings.garage.report.error),
  })
  return (
    <Button variant='outline' disabled={isPending} onPress={() => mutate()}>
      {isPending ? (
        <ButtonSpinner />
      ) : (
        <ButtonIcon
          name={{
            ios: 'square.and.arrow.up',
            android: 'picture_as_pdf',
            web: 'picture_as_pdf',
          }}
        />
      )}
      <ButtonText>{strings.garage.report.share}</ButtonText>
    </Button>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, color: colors.mutedForeground },
}))
