import {
  type CityDay,
  type CityNotice,
  isCityConfirmed,
  type PicoYPlacaCity,
  plateDigit,
  type RuleSource,
} from '@rodada/core'
import type { ReactNode } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { Card, CardTitle } from '../components/ui/card'
import { Chip, ChipGroup } from '../components/ui/chip'
import { Icon } from '../components/ui/icon'
import { font, MIN_TOUCH, space } from '../components/ui/tokens'
import { StatusBadge } from '../garage/status-badge'
import { locale, strings } from '../i18n/strings'
import { formatDay } from '../papers/legal-status'
import { createStyles, useColors } from '../theme/use-theme'
import { setGroup, usePicoYPlacaSettings } from './settings'
import {
  localText,
  VERDICT_TONES,
  verdictReasons,
  verdictText,
  type When,
} from './text'
import { useCityDays } from './use-chosen-cities'

export function CityDetail({
  city,
  plate,
}: {
  city: PicoYPlacaCity
  plate: string | null
}) {
  const styles = useStyles()
  const { today, tomorrow } = useCityDays(city, plate)
  const confirmed = isCityConfirmed(city, today.day)
  const notices = city.notices.filter(
    (notice) => notice.from <= today.day && today.day <= notice.until
  )
  return (
    <Card>
      <View style={styles.header}>
        <CardTitle>{city.name}</CardTitle>
        <StatusBadge
          tone={VERDICT_TONES[today.verdict.type]}
          label={strings.picoYPlaca.badge[today.verdict.type]}
        />
      </View>
      <DayText status={today} when='today' />
      <DayText status={tomorrow} when='tomorrow' />
      {confirmed ? <CountedDigit city={city} plate={plate} /> : null}
      {city.groups.length > 0 ? <GroupPicker city={city} /> : null}
      <Fact title={strings.picoYPlaca.appliesTo}>
        <Text style={styles.body}>{localText(city.applies)}</Text>
      </Fact>
      {city.exempt === null ? null : (
        <Fact title={strings.picoYPlaca.exemptions}>
          <Text style={styles.body}>{localText(city.exempt)}</Text>
        </Fact>
      )}
      <Notices
        title={strings.picoYPlaca.limits}
        notices={notices.filter((notice) => notice.kind !== 'passenger')}
      />
      <Notices
        title={strings.picoYPlaca.passenger}
        notices={notices.filter((notice) => notice.kind === 'passenger')}
      />
      <Fact title={strings.picoYPlaca.sources}>
        <Text style={styles.body}>
          {validityText(city, confirmed)}{' '}
          {strings.picoYPlaca.consulted(formatDay(city.consultedOn, locale))}
        </Text>
        {city.sources.map((source) => (
          <SourceLink key={source.id} source={source} />
        ))}
      </Fact>
    </Card>
  )
}

const validityText = (city: PicoYPlacaCity, confirmed: boolean) => {
  const day = formatDay(city.confirmedUntil, locale)
  if (!confirmed) return strings.picoYPlaca.validity.expired(day)
  return city.untilKind === 'norm'
    ? strings.picoYPlaca.validity.norm(day)
    : strings.picoYPlaca.validity.review(day)
}

function DayText({ status, when }: { status: CityDay; when: When }) {
  const styles = useStyles()
  const verdict = status.verdict
  const areas = verdict.type === 'restricted' ? verdict.areas : []
  return (
    <View style={styles.day}>
      <Text style={styles.verdict}>{verdictText(verdict, when)}</Text>
      {[...verdictReasons(verdict), ...areas.map(localText)].map((line) => (
        <Text key={line} style={styles.meta}>
          {line}
        </Text>
      ))}
      {status.digits.length > 0 ? (
        <Text style={styles.meta}>
          {strings.picoYPlaca.digits(when, status.digits.join(', '))}
        </Text>
      ) : null}
    </View>
  )
}

function CountedDigit({
  city,
  plate,
}: {
  city: PicoYPlacaCity
  plate: string | null
}) {
  const styles = useStyles()
  const position = city.plateDigit
  if (position !== 'first' && position !== 'last') return null
  const digit = plateDigit(plate, position)
  if (digit === null) return null
  return (
    <Text style={styles.body}>
      {strings.picoYPlaca.counts[position](digit)}
    </Text>
  )
}

function GroupPicker({ city }: { city: PicoYPlacaCity }) {
  const styles = useStyles()
  const chosen = usePicoYPlacaSettings((state) => state.groups[city.id])
  return (
    <Fact title={strings.picoYPlaca.registered}>
      <ChipGroup>
        {city.groups.map((group) => (
          <Chip
            key={group.id}
            label={localText(group.name)}
            selected={chosen === group.id}
            onPress={() => void setGroup(city.id, group.id)}
          />
        ))}
      </ChipGroup>
      {chosen === undefined ? (
        <Text style={styles.meta}>{strings.picoYPlaca.registeredHint}</Text>
      ) : null}
    </Fact>
  )
}

function Notices({
  title,
  notices,
}: {
  title: string
  notices: readonly CityNotice[]
}) {
  const styles = useStyles()
  if (notices.length === 0) return null
  return (
    <Fact title={title}>
      {notices.map((notice) => (
        <Text key={notice.text.es} style={styles.body}>
          {localText(notice.text)}
        </Text>
      ))}
    </Fact>
  )
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles()
  return (
    <View style={styles.fact}>
      <Text accessibilityRole='header' style={styles.factTitle}>
        {title}
      </Text>
      {children}
    </View>
  )
}

function SourceLink({ source }: { source: RuleSource }) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole='link'
      android_ripple={{ color: colors.pressed }}
      onPress={() => void Linking.openURL(source.url)}
      style={styles.source}
    >
      <View style={styles.sourceText}>
        <Text style={styles.link}>{source.title}</Text>
        {source.norm === null ? null : (
          <Text style={styles.meta}>{source.norm}</Text>
        )}
      </View>
      <Icon
        name={{
          ios: 'arrow.up.right',
          android: 'open_in_new',
          web: 'open_in_new',
        }}
        size={18}
        tintColor={colors.primary}
      />
    </Pressable>
  )
}

const useStyles = createStyles((colors) => ({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  day: { gap: 2 },
  verdict: { ...font.body, fontWeight: '700', color: colors.foreground },
  body: { ...font.body, color: colors.foreground },
  meta: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
  fact: { gap: space.xs },
  factTitle: { ...font.label, color: colors.mutedForeground },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: MIN_TOUCH,
  },
  sourceText: { flex: 1, gap: 2 },
  link: { ...font.body, fontWeight: '600', color: colors.primary },
}))
