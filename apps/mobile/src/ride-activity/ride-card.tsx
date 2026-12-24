import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui'
import {
  accessibilityElement,
  activityBackgroundTint,
  dynamicTypeSize,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  padding,
} from '@expo/ui/swift-ui/modifiers'
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets'
import type { NativePalette, NativePalettes } from '../theme/native-palette'
import type { RideStatus } from './plan'

export type RideCardProps = {
  readonly startedAt: number
  readonly seenAt: number
  readonly status: RideStatus
  readonly statusText: string
  readonly staleText: string
  readonly distance: string
  readonly palettes: NativePalettes
  readonly island: NativePalette
}

const RideCard = (
  props: RideCardProps,
  environment: LiveActivityEnvironment
) => {
  'widget'
  const longestRideMs = 24 * 60 * 60 * 1000
  const stale = environment.isStale === true
  const banner = props.palettes[environment.colorScheme]
  const symbol = () => {
    if (stale) return 'exclamationmark.triangle.fill'
    if (props.status === 'noGps') return 'location.slash.fill'
    return props.status === 'moving'
      ? 'record.circle.fill'
      : 'pause.circle.fill'
  }
  const tone = (colors: NativePalette) => {
    if (stale || props.status === 'noGps') return colors.destructive
    return props.status === 'moving' ? colors.success : colors.warning
  }
  const icon = (colors: NativePalette) => (
    <Image systemName={symbol()} size={16} color={tone(colors)} />
  )
  const status = (colors: NativePalette) => (
    <Text
      modifiers={[
        font({ textStyle: 'subheadline', weight: 'semibold' }),
        foregroundStyle(colors.foreground),
        lineLimit(2),
      ]}
    >
      {stale ? props.staleText : props.statusText}
    </Text>
  )
  const clock = (
    colors: NativePalette,
    alignment: 'leading' | 'trailing',
    textStyle: 'title' | 'headline'
  ) => (
    <Text
      timerInterval={{
        lower: new Date(props.startedAt),
        upper: new Date(props.startedAt + longestRideMs),
      }}
      countsDown={false}
      pauseTime={stale ? new Date(props.seenAt) : undefined}
      modifiers={[
        font({ textStyle, weight: 'bold' }),
        monospacedDigit(),
        foregroundStyle(colors.foreground),
        multilineTextAlignment(alignment),
        lineLimit(1),
        minimumScaleFactor(0.6),
        frame({ maxWidth: Infinity, alignment }),
      ]}
    />
  )
  const distance = (colors: NativePalette, textStyle: 'title' | 'headline') => (
    <Text
      modifiers={[
        font({ textStyle, weight: 'bold' }),
        monospacedDigit(),
        foregroundStyle(colors.foreground),
        lineLimit(1),
        minimumScaleFactor(0.6),
      ]}
    >
      {props.distance}
    </Text>
  )
  const figures = (colors: NativePalette) => (
    <HStack spacing={12} alignment='firstTextBaseline'>
      {distance(colors, 'title')}
      {clock(colors, 'trailing', 'title')}
    </HStack>
  )
  return {
    banner: (
      <VStack
        alignment='leading'
        spacing={8}
        modifiers={[
          padding({ all: 16 }),
          dynamicTypeSize({ max: 'xxLarge' }),
          activityBackgroundTint(banner.card),
          accessibilityElement('combine'),
        ]}
      >
        <HStack spacing={8}>
          {icon(banner)}
          {status(banner)}
          <Spacer minLength={0} />
          <Text
            modifiers={[
              font({ textStyle: 'subheadline', weight: 'bold' }),
              foregroundStyle(banner.primary),
            ]}
          >
            Rodada
          </Text>
        </HStack>
        {figures(banner)}
      </VStack>
    ),
    bannerSmall: (
      <VStack
        alignment='leading'
        spacing={2}
        modifiers={[
          padding({ all: 8 }),
          activityBackgroundTint(banner.card),
          accessibilityElement('combine'),
        ]}
      >
        <HStack spacing={6}>
          {icon(banner)}
          {distance(banner, 'headline')}
        </HStack>
        {clock(banner, 'leading', 'headline')}
      </VStack>
    ),
    compactLeading: icon(props.island),
    compactTrailing: distance(props.island, 'headline'),
    minimal: icon(props.island),
    expandedLeading: (
      <HStack modifiers={[padding({ leading: 4 })]}>
        {icon(props.island)}
      </HStack>
    ),
    expandedCenter: status(props.island),
    expandedBottom: figures(props.island),
  }
}

export const rideActivity = createLiveActivity<RideCardProps>(
  'Rodada',
  RideCard
)
