import { type ReactNode, useState } from 'react'
import { type GestureResponderEvent, View } from 'react-native'
import { Button, ButtonIcon } from '../components/ui/button'
import { Segmented } from '../components/ui/segmented'
import { fieldGrow, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useFormat } from '../settings/use-format'
import { createStyles } from '../theme/use-theme'
import { RATES } from './playback-state'
import { useFrame, usePlayback, usePlaybackState } from './use-playback'

const THUMB = 22
const STEP_S = 3

export function ReplayControls() {
  const styles = useStyles()
  return (
    <View style={styles.controls}>
      <Scrubber />
      <View style={styles.row}>
        <PlayButton />
        <RatePicker />
      </View>
    </View>
  )
}

function PlayButton() {
  const { replay, play, pause } = usePlayback()
  const playing = usePlaybackState((state) => state.playing)
  const ended = usePlaybackState((state) => state.timeS >= replay.durationS)
  if (playing)
    return (
      <RoundButton label={strings.replay.pause} onPress={pause}>
        <ButtonIcon
          name={{ ios: 'pause.fill', android: 'pause', web: 'pause' }}
        />
      </RoundButton>
    )
  if (ended)
    return (
      <RoundButton label={strings.replay.restart} onPress={play}>
        <ButtonIcon
          name={{
            ios: 'arrow.counterclockwise',
            android: 'replay',
            web: 'replay',
          }}
        />
      </RoundButton>
    )
  return (
    <RoundButton label={strings.replay.play} onPress={play}>
      <ButtonIcon
        name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
      />
    </RoundButton>
  )
}

function RoundButton({
  label,
  onPress,
  children,
}: {
  label: string
  onPress: () => void
  children: ReactNode
}) {
  const styles = useStyles()
  return (
    <Button
      size='icon'
      accessibilityLabel={label}
      style={styles.play}
      onPress={onPress}
    >
      {children}
    </Button>
  )
}

function RatePicker() {
  const { setRate } = usePlayback()
  const rate = usePlaybackState((state) => state.rate)
  return (
    <View accessibilityLabel={strings.replay.rate} style={fieldGrow}>
      <Segmented
        options={RATES}
        value={rate}
        labels={strings.replay.rates}
        onChange={setRate}
      />
    </View>
  )
}

function Scrubber() {
  const styles = useStyles()
  const { distance } = useFormat()
  const { replay, store, seek, pause } = usePlayback()
  const [width, setWidth] = useState(0)
  const frame = useFrame(10)
  const share = usePlaybackState(
    (state) => Math.round((state.timeS / replay.durationS) * 500) / 500
  )
  const scrub = (event: GestureResponderEvent) => {
    if (width > 0)
      seek((event.nativeEvent.locationX / width) * replay.durationS)
  }
  return (
    <View
      accessible
      accessibilityRole='adjustable'
      accessibilityLabel={strings.replay.scrubber}
      accessibilityValue={{
        text: strings.replay.scrubberValue(
          Math.round(share * 100),
          distance(frame.distanceM)
        ),
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        seek(
          store.getState().timeS +
            (event.nativeEvent.actionName === 'increment' ? STEP_S : -STEP_S)
        )
      }
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => {
        pause()
        scrub(event)
      }}
      onResponderMove={scrub}
      style={styles.scrubber}
    >
      <View pointerEvents='none' style={styles.track}>
        <View style={[styles.fill, { transform: [{ scaleX: share }] }]} />
      </View>
      <View
        pointerEvents='none'
        style={[
          styles.thumb,
          { transform: [{ translateX: share * (width - THUMB) }] },
        ]}
      />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  controls: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  play: { width: 56, height: 56 },
  scrubber: { height: MIN_TOUCH, justifyContent: 'center' },
  track: {
    height: 6,
    overflow: 'hidden',
    borderRadius: radius.full,
    backgroundColor: colors.border,
  },
  fill: {
    height: 6,
    transformOrigin: 'left',
    backgroundColor: colors.primary,
  },
  thumb: {
    position: 'absolute',
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: radius.full,
    borderWidth: 3,
    borderColor: colors.background,
    backgroundColor: colors.primary,
  },
}))
