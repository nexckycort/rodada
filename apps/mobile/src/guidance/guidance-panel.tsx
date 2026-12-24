import { Text, View } from 'react-native'
import { Button, ButtonIcon } from '../components/ui/button'
import { font, radius, space } from '../components/ui/tokens'
import { formatDuration } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { RoutePointer, StopFollowingButton } from '../routes/follow-parts'
import { useFollow } from '../routes/follow-store'
import { followText } from '../routes/follow-text'
import { useRoadDistance } from '../routes/use-road-distance'
import { setVoice, usePreferences } from '../settings/preferences'
import { createStyles, useColors } from '../theme/use-theme'
import { useGuidance } from './guidance-store'
import { maneuverText, wayBackText } from './guidance-text'
import { ManeuverIcon } from './maneuver-icon'
import { hush } from './speech'

export function GuidancePanel() {
  const styles = useStyles()
  const phase = useGuidance((state) => state.navigation?.phase)
  const alert = phase === 'offRoute' || phase === 'wrongWay'
  return (
    <View style={[styles.panel, alert ? styles.alert : null]}>
      {phase === 'onRoute' ? <NextTurn /> : null}
      {phase === 'offRoute' ? <OffRoute /> : null}
      {phase === 'arrived' ? <Arrived /> : null}
      {phase === 'approaching' || phase === 'wrongWay' ? <OnTheWay /> : null}
      <View style={styles.footer}>
        <Remaining />
        <VoiceButton />
        <StopFollowingButton />
      </View>
    </View>
  )
}

function NextTurn() {
  const styles = useStyles()
  const colors = useColors()
  const distance = useRoadDistance()
  const maneuver = useGuidance((state) => state.navigation?.maneuver)
  const followedBy = useGuidance((state) => state.navigation?.followedBy)
  if (!maneuver) return null
  const place = maneuver.toward ?? maneuver.street
  return (
    <View accessible style={styles.turn}>
      <ManeuverIcon kind={maneuver.kind} size={TURN_ICON} color={colors.stop} />
      <View style={styles.text}>
        <Text
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          style={styles.distance}
        >
          {distance(maneuver.distanceM)}
        </Text>
        <Text style={styles.action}>
          {maneuverText(maneuver, strings.guidance)}
        </Text>
        {place === null ? null : (
          <Text numberOfLines={1} style={styles.place}>
            {place}
          </Text>
        )}
        {followedBy ? (
          <Text style={styles.detail}>
            {strings.guidance.followedBy(
              maneuverText(followedBy, strings.guidance).toLowerCase()
            )}
          </Text>
        ) : null}
      </View>
    </View>
  )
}

function OffRoute() {
  const styles = useStyles()
  const distance = useRoadDistance()
  const back = useGuidance((state) => state.navigation?.back)
  const recalculation = useGuidance((state) => state.recalculation)
  return (
    <View style={styles.turn}>
      <RoutePointer size={TURN_ICON} />
      <View style={styles.text}>
        <Text style={styles.action}>
          {back ? wayBackText(back, distance, strings) : strings.guidance.left}
        </Text>
        {recalculation === 'idle' ? null : (
          <Text accessibilityLiveRegion='polite' style={styles.detail}>
            {recalculation === 'asking'
              ? strings.guidance.recalculating
              : strings.guidance.notRecalculated[recalculation]}
          </Text>
        )}
      </View>
    </View>
  )
}

function OnTheWay() {
  const styles = useStyles()
  const distance = useRoadDistance()
  const avgKmh = useRecorder((state) => state.live.avgMovingKmh)
  const text = useFollow(
    (state) =>
      state.session &&
      followText(state.session, avgKmh, distance, strings.routes)
  )
  return (
    <View accessible style={styles.turn}>
      <RoutePointer size={TURN_ICON} />
      <Text style={[styles.action, styles.text]}>{text}</Text>
    </View>
  )
}

function Arrived() {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View accessible accessibilityLiveRegion='polite' style={styles.turn}>
      <ManeuverIcon kind='arrive' size={TURN_ICON} color={colors.stop} />
      <Text style={[styles.action, styles.text]}>
        {strings.guidance.arrived}
      </Text>
    </View>
  )
}

function Remaining() {
  const styles = useStyles()
  const distance = useRoadDistance()
  const text = useGuidance(({ navigation }) => {
    if (navigation === null || navigation.phase === 'arrived') return null
    return navigation.remainingS === null
      ? strings.routes.status.onRoute(distance(navigation.remainingM))
      : strings.guidance.remaining(
          distance(navigation.remainingM),
          formatDuration(Math.ceil(navigation.remainingS / 60) * 60)
        )
  })
  const arrival = useGuidance(({ navigation, arrivesAt }) =>
    navigation?.phase === 'onRoute' && arrivesAt !== null
      ? strings.guidance.arrivesAt(clock.format(arrivesAt))
      : null
  )
  return (
    <View accessible style={styles.text}>
      {text === null ? null : <Text style={styles.remaining}>{text}</Text>}
      {arrival === null ? null : <Text style={styles.detail}>{arrival}</Text>}
    </View>
  )
}

function VoiceButton() {
  const voice = usePreferences((state) => state.voice)
  return (
    <Button
      size='icon'
      variant='ghost'
      accessibilityLabel={
        voice ? strings.guidance.mute : strings.guidance.unmute
      }
      onPress={() => {
        hush()
        void setVoice(!voice)
      }}
    >
      <ButtonIcon
        name={
          voice
            ? {
                ios: 'speaker.wave.2.fill',
                android: 'volume_up',
                web: 'volume_up',
              }
            : {
                ios: 'speaker.slash.fill',
                android: 'volume_off',
                web: 'volume_off',
              }
        }
      />
    </Button>
  )
}

const TURN_ICON = 56

const clock = new Intl.DateTimeFormat(locale, {
  hour: 'numeric',
  minute: '2-digit',
})

const useStyles = createStyles((colors) => ({
  panel: {
    gap: space.xs,
    padding: space.sm,
    paddingLeft: space.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.muted,
  },
  alert: { borderColor: colors.warning, borderWidth: 2 },
  turn: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1 },
  distance: {
    ...font.title,
    fontSize: 34,
    lineHeight: 40,
    color: colors.foreground,
  },
  action: { ...font.body, fontWeight: '700', color: colors.foreground },
  place: { ...font.body, color: colors.foreground },
  detail: { ...font.label, color: colors.mutedForeground },
  footer: { flexDirection: 'row', alignItems: 'center' },
  remaining: { ...font.label, fontWeight: '700', color: colors.foreground },
}))
