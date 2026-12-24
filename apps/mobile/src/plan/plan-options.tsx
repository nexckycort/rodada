import { Text, View } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { Chip, ChipGroup } from '../components/ui/chip'
import { Section, SectionHeader } from '../components/ui/section'
import { Segmented } from '../components/ui/segmented'
import { SwitchRow } from '../components/ui/switch-row'
import { font, MIN_TOUCH, space } from '../components/ui/tokens'
import { formatRoundDistance } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { usePreferences } from '../settings/preferences'
import { createStyles } from '../theme/use-theme'
import { PlaceSearch } from './place-search'
import {
  AVOIDABLE,
  CURVE_LEVELS,
  LOOP_DISTANCES_M,
  MAX_STOPS,
  removeStop,
  TRIPS,
} from './plan-draft'
import { usePlan } from './plan-provider'

export function TripOption() {
  const { draft, change } = usePlan()
  return (
    <Section>
      <SectionHeader title={strings.plan.tripLabel} />
      <Segmented
        options={TRIPS}
        value={draft.trip}
        labels={strings.plan.trip}
        onChange={(trip) => change({ ...draft, trip })}
      />
      <Origin />
      {draft.trip === 'loop' ? <LoopDistance /> : <Destination />}
    </Section>
  )
}

function Origin() {
  const styles = useStyles()
  const { draft, here, locating, change, locate } = usePlan()
  if (draft.origin !== null && here !== null)
    return (
      <View style={styles.origin}>
        <Text style={styles.originText}>{strings.plan.origin.chosen}</Text>
        <Button
          size='sm'
          variant='outline'
          onPress={() => change({ ...draft, origin: null })}
        >
          <ButtonText>{strings.plan.origin.locate}</ButtonText>
        </Button>
      </View>
    )
  if (draft.origin !== null)
    return <Text style={styles.hint}>{strings.plan.origin.chosen}</Text>
  if (here !== null)
    return <Text style={styles.hint}>{strings.plan.origin.here}</Text>
  if (locating)
    return <Text style={styles.hint}>{strings.plan.origin.locating}</Text>
  return (
    <View style={styles.missing}>
      <Text style={styles.hint}>{strings.plan.origin.missing}</Text>
      <Button size='sm' variant='outline' onPress={locate}>
        <ButtonText>{strings.plan.origin.locate}</ButtonText>
      </Button>
    </View>
  )
}

function LoopDistance() {
  const styles = useStyles()
  const { draft, change } = usePlan()
  const units = usePreferences((state) => state.units)
  return (
    <View style={styles.missing}>
      <Text style={styles.hint}>{strings.plan.loopHint}</Text>
      <Text style={styles.label}>{strings.plan.loopDistance}</Text>
      <ChipGroup>
        {LOOP_DISTANCES_M.map((loopM) => (
          <Chip
            key={loopM}
            label={formatRoundDistance(loopM, locale, units)}
            selected={loopM === draft.loopM}
            onPress={() => change({ ...draft, loopM, variant: 0 })}
          />
        ))}
      </ChipGroup>
    </View>
  )
}

function Destination() {
  const styles = useStyles()
  const { draft, change } = usePlan()
  return (
    <View style={styles.missing}>
      {draft.stops.length < MAX_STOPS ? (
        <PlaceSearch />
      ) : (
        <Text style={styles.hint}>{strings.plan.full}</Text>
      )}
      {draft.stops.length === 0 ? (
        <Text style={styles.hint}>{strings.plan.mapHint}</Text>
      ) : null}
      {draft.stops.map((stop, index) => {
        const name = stop.name ?? strings.plan.point(index + 1)
        return (
          <View key={stop.id} style={styles.stop}>
            <Text numberOfLines={2} style={styles.stopName}>
              {`${index + 1}. ${name}`}
            </Text>
            <Button
              size='icon'
              variant='ghost'
              accessibilityLabel={strings.plan.removePoint(name)}
              onPress={() => change(removeStop(draft, stop.id))}
            >
              <ButtonIcon
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
              />
            </Button>
          </View>
        )
      })}
    </View>
  )
}

export function CurvesOption() {
  const { draft, change } = usePlan()
  return (
    <Section>
      <SectionHeader title={strings.plan.curvesLabel} />
      <ChipGroup>
        {CURVE_LEVELS.map((curves) => (
          <Chip
            key={curves}
            label={strings.plan.curves[curves]}
            selected={curves === draft.curves}
            onPress={() => change({ ...draft, curves })}
          />
        ))}
      </ChipGroup>
    </Section>
  )
}

export function AvoidOption() {
  const { draft, change } = usePlan()
  return (
    <Section>
      <SectionHeader title={strings.plan.avoidLabel} />
      {AVOIDABLE.map((road) => (
        <SwitchRow
          key={road}
          label={strings.plan.avoid[road]}
          value={draft.avoid[road]}
          onChange={(avoided) =>
            change({ ...draft, avoid: { ...draft.avoid, [road]: avoided } })
          }
        />
      ))}
    </Section>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
  label: { ...font.label, color: colors.foreground },
  missing: { gap: space.sm },
  origin: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  originText: {
    ...font.label,
    fontWeight: '500',
    flex: 1,
    color: colors.mutedForeground,
  },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: MIN_TOUCH,
  },
  stopName: { ...font.body, flex: 1, color: colors.foreground },
}))
