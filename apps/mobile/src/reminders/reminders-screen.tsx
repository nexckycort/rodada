import { useRouter } from 'expo-router'
import { Text } from 'react-native'
import { useActiveBike } from '../bike/queries'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ListGroup, ListRow, RowChevron } from '../components/ui/list-row'
import { ScrollScreen } from '../components/ui/screen'
import { Section, SectionHeader } from '../components/ui/section'
import { Skeleton } from '../components/ui/skeleton'
import { SwitchRow } from '../components/ui/switch-row'
import { font } from '../components/ui/tokens'
import { careIntervals } from '../garage/care-plan'
import { isoDay } from '../garage/days'
import { intervalText } from '../garage/due-text'
import { documentIcon, serviceIcon } from '../garage/icons'
import { serviceLabel } from '../garage/labels'
import { useGarage } from '../garage/queries'
import { locale, strings } from '../i18n/strings'
import { formatDay } from '../papers/legal-status'
import { PICO_Y_PLACA_ICON } from '../pico-y-placa/icon'
import { ReminderSwitches } from '../pico-y-placa/reminder-switches'
import { useCitiesChosen } from '../pico-y-placa/settings'
import { setReminder, usePreferences } from '../settings/preferences'
import { createStyles } from '../theme/use-theme'
import { noticeText } from './notice-text'
import type { NoticeItem, ReminderSettings } from './plan'
import {
  useEnableNotifications,
  useNotices,
  useNotificationAccess,
} from './queries'

const TOPICS: readonly (keyof ReminderSettings)[] = [
  'documents',
  'services',
  'odometer',
]

const HINTS: Record<keyof ReminderSettings, string> = {
  documents: strings.garage.reminders.documentsHint,
  services: strings.garage.reminders.servicesHint,
  odometer: strings.garage.reminders.odometerHint,
}

const UPCOMING = 8

export function RemindersScreen() {
  const reminders = usePreferences((state) => state.reminders)
  const bike = useActiveBike()
  const citiesChosen = useCitiesChosen()
  return (
    <ScrollScreen edges='bottom'>
      <PermissionCard />
      <Card>
        {TOPICS.map((topic) => (
          <SwitchRow
            key={topic}
            label={strings.garage.reminders[topic]}
            hint={HINTS[topic]}
            value={reminders[topic]}
            onChange={(enabled) => void setReminder(topic, enabled)}
          />
        ))}
      </Card>
      {citiesChosen ? <ReminderSwitches /> : null}
      <UpcomingNotices />
      {bike.data ? <Intervals bikeId={bike.data.id} /> : null}
    </ScrollScreen>
  )
}

export function PermissionCard() {
  const styles = useStyles()
  const access = useNotificationAccess()
  const { mutate, isPending } = useEnableNotifications()
  if (access.data === undefined || access.data === 'granted') return null
  const current = access.data
  return (
    <Card style={styles.permission}>
      <CardTitle>{strings.garage.reminders.permissionTitle}</CardTitle>
      <Text style={styles.body}>{strings.garage.reminders.permissionBody}</Text>
      <Button disabled={isPending} onPress={() => mutate(current)}>
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.garage.reminders.permissionButton}</ButtonText>
      </Button>
    </Card>
  )
}

const iconOf = (item: NoticeItem | undefined) => {
  if (item?.type === 'document') return documentIcon(item.kind)
  if (item?.type.startsWith('pico-y-placa')) return PICO_Y_PLACA_ICON
  return serviceIcon(item?.type === 'service' ? item.kind : 'tire-pressure')
}

function UpcomingNotices() {
  const styles = useStyles()
  const notices = useNotices()
  return (
    <Section>
      <SectionHeader title={strings.garage.reminders.upcoming} />
      {notices.isPending ? (
        <>
          <Skeleton height={68} rounded='lg' />
          <Skeleton height={68} rounded='lg' />
        </>
      ) : notices.data === undefined || notices.data.length === 0 ? (
        <Text style={styles.hint}>{strings.garage.reminders.none}</Text>
      ) : (
        <ListGroup>
          {notices.data.slice(0, UPCOMING).map((notice) => (
            <ListRow
              key={notice.id}
              icon={iconOf(notice.items[0])}
              title={notice.items.map(noticeText).join('\n')}
              meta={`${formatDay(isoDay(notice.at), locale)} · ${notice.bikeName}`}
            />
          ))}
        </ListGroup>
      )}
    </Section>
  )
}

function Intervals({ bikeId }: { bikeId: string }) {
  const { push } = useRouter()
  const garage = useGarage(bikeId)
  if (!garage.data) return <Skeleton height={220} rounded='lg' />
  return (
    <Section>
      <SectionHeader title={strings.garage.reminders.plans} />
      <ListGroup>
        {careIntervals(garage.data.plans)
          .filter((plan) => plan.enabled)
          .map((plan) => (
            <ListRow
              key={plan.kind}
              icon={serviceIcon(plan.kind)}
              title={serviceLabel(plan.kind, plan.name)}
              meta={intervalText(plan)}
              onPress={() =>
                push({
                  pathname: '/garage/plan',
                  params: { bikeId, kind: plan.kind },
                })
              }
            >
              <RowChevron />
            </ListRow>
          ))}
      </ListGroup>
    </Section>
  )
}

const useStyles = createStyles((colors) => ({
  permission: {
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primary,
  },
  body: { ...font.body, color: colors.foreground },
  hint: { ...font.label, color: colors.mutedForeground },
}))
