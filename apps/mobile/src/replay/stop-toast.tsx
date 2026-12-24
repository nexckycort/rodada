import type { Stop } from '@rodada/core'
import { Image } from 'expo-image'
import { useEffect } from 'react'
import { AccessibilityInfo, Text, View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { Icon } from '../components/ui/icon'
import { font, radius, space } from '../components/ui/tokens'
import { stopIcon } from '../stops/stop-kind'
import { createStyles, useColors } from '../theme/use-theme'
import { stopDetail, stopName } from './stop-text'
import { useFrame, usePlaybackState } from './use-playback'

const CHECKS_PER_SECOND = 6

export function StopToast({ stops }: { stops: readonly Stop[] }) {
  const { stopId } = useFrame(CHECKS_PER_SECOND)
  const playing = usePlaybackState((state) => state.playing)
  const stop = stops.find((item) => item.id === stopId)
  const spoken =
    stop && playing ? `${stopName(stop)}. ${stopDetail(stop)}` : null
  useEffect(() => {
    if (spoken !== null) AccessibilityInfo.announceForAccessibility(spoken)
  }, [spoken])
  return stop ? <StopPanel key={stop.id} stop={stop} /> : null
}

function StopPanel({ stop }: { stop: Stop }) {
  const styles = useStyles()
  const colors = useColors()
  const photo = stop.photos[0]
  return (
    <Animated.View
      pointerEvents='none'
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={styles.panel}
    >
      {photo ? (
        <Image source={photo.uri} contentFit='cover' style={styles.photo} />
      ) : (
        <View style={styles.icon}>
          <Icon
            name={stopIcon(stop.kind)}
            size={22}
            tintColor={colors.stopForeground}
          />
        </View>
      )}
      <View style={styles.texts}>
        <Text numberOfLines={2} style={styles.name}>
          {stopName(stop)}
        </Text>
        <Text numberOfLines={1} style={styles.detail}>
          {stopDetail(stop)}
        </Text>
      </View>
    </Animated.View>
  )
}

const useStyles = createStyles((colors) => ({
  panel: {
    position: 'absolute',
    top: space.md,
    left: space.md,
    right: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.sm,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.card,
  },
  photo: { width: 108, height: 84, borderRadius: radius.md },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.stop,
  },
  texts: { flex: 1, gap: 2 },
  name: { ...font.heading, color: colors.foreground },
  detail: { ...font.label, color: colors.mutedForeground },
}))
