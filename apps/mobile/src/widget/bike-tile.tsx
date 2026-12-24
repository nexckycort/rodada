import { HStack, Link, Spacer, Text, VStack } from '@expo/ui/swift-ui'
import {
  accessibilityElement,
  accessibilityLabel,
  background,
  containerBackground,
  dynamicTypeSize,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  padding,
  shapes,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers'
import { createWidget, type WidgetEnvironment } from 'expo-widgets'
import type { NativePalettes } from '../theme/native-palette'
import type { BikeContent } from './content'
import type { WidgetRow } from './rows'

type BikeTileProps = BikeContent & {
  readonly ride: string
  readonly palettes: NativePalettes
}

const BikeTile = (props: BikeTileProps, environment: WidgetEnvironment) => {
  'widget'
  const recordUrl = 'rodada://record'
  const colors = props.palettes[environment.colorScheme ?? 'light']
  const fullColor = environment.widgetRenderingMode === 'fullColor'
  const ink = (color: string, level: 'primary' | 'secondary') =>
    foregroundStyle(fullColor ? color : { type: 'hierarchical', style: level })
  const fill = (color: string, radius: number) =>
    background(
      fullColor ? color : { type: 'hierarchical', style: 'quaternary' },
      shapes.roundedRectangle({ cornerRadius: radius })
    )
  const toneInk = (row: WidgetRow) => {
    if (row.tone === 'late') return ink(colors.destructive, 'primary')
    return row.tone === 'soon'
      ? ink(colors.warning, 'primary')
      : ink(colors.mutedForeground, 'secondary')
  }
  const oneLine = [lineLimit(1), minimumScaleFactor(0.75)]
  const next = props.rows[0]
  const spoken = [
    props.title,
    props.detail,
    ...props.rows.map((row) => `${row.title}: ${row.detail}`),
  ].join('. ')

  if (environment.widgetFamily === 'accessoryInline')
    return (
      <Text modifiers={[containerBackground(colors.card, 'widget')]}>
        {next
          ? `${next.title}: ${next.detail}`
          : `${props.title} · ${props.detail}`}
      </Text>
    )

  if (environment.widgetFamily === 'accessoryRectangular')
    return (
      <VStack
        alignment='leading'
        spacing={1}
        modifiers={[
          frame({ maxWidth: Infinity, alignment: 'leading' }),
          accessibilityElement('ignore'),
          accessibilityLabel(spoken),
          containerBackground(colors.card, 'widget'),
        ]}
      >
        <Text modifiers={[font({ textStyle: 'headline' }), lineLimit(1)]}>
          {next ? next.title : props.title}
        </Text>
        <Text modifiers={[font({ textStyle: 'subheadline' }), ...oneLine]}>
          {next ? next.detail : props.detail}
        </Text>
        {next ? (
          <Text
            modifiers={[
              font({ textStyle: 'caption' }),
              ink(colors.mutedForeground, 'secondary'),
              lineLimit(1),
            ]}
          >
            {`${props.title} · ${props.detail}`}
          </Text>
        ) : null}
      </VStack>
    )

  const heading = (
    <VStack alignment='leading' spacing={0}>
      <Text
        modifiers={[
          font({ textStyle: 'headline', weight: 'bold' }),
          ink(colors.foreground, 'primary'),
          ...oneLine,
        ]}
      >
        {props.title}
      </Text>
      <Text
        modifiers={[
          font({ textStyle: 'footnote', weight: 'semibold' }),
          ink(colors.mutedForeground, 'secondary'),
          ...oneLine,
        ]}
      >
        {props.detail}
      </Text>
    </VStack>
  )

  if (environment.widgetFamily === 'systemSmall')
    return (
      <VStack
        alignment='leading'
        spacing={6}
        modifiers={[
          frame({
            maxWidth: Infinity,
            maxHeight: Infinity,
            alignment: 'topLeading',
          }),
          dynamicTypeSize({ max: 'xLarge' }),
          accessibilityElement('ignore'),
          accessibilityLabel(`${spoken}. ${props.ride}`),
          widgetURL(recordUrl),
          containerBackground(colors.card, 'widget'),
        ]}
      >
        {heading}
        <Spacer minLength={0} />
        {next ? (
          <VStack alignment='leading' spacing={0}>
            <Text
              modifiers={[
                font({ textStyle: 'footnote', weight: 'bold' }),
                ink(colors.foreground, 'primary'),
                ...oneLine,
              ]}
            >
              {next.title}
            </Text>
            <Text
              modifiers={[
                font({ textStyle: 'caption', weight: 'semibold' }),
                toneInk(next),
                ...oneLine,
              ]}
            >
              {next.detail}
            </Text>
          </VStack>
        ) : null}
        <Spacer minLength={0} />
        <Text
          modifiers={[
            font({ textStyle: 'subheadline', weight: 'bold' }),
            ink(colors.primaryForeground, 'primary'),
            lineLimit(1),
            frame({ maxWidth: Infinity, minHeight: 34 }),
            fill(colors.primary, 17),
          ]}
        >
          {props.ride}
        </Text>
      </VStack>
    )

  return (
    <VStack
      alignment='leading'
      spacing={6}
      modifiers={[
        frame({
          maxWidth: Infinity,
          maxHeight: Infinity,
          alignment: 'topLeading',
        }),
        dynamicTypeSize({ max: 'xLarge' }),
        containerBackground(colors.card, 'widget'),
      ]}
    >
      <HStack spacing={8}>
        {heading}
        <Spacer minLength={0} />
        <Link destination={recordUrl}>
          <Text
            modifiers={[
              font({ textStyle: 'subheadline', weight: 'bold' }),
              ink(colors.primaryForeground, 'primary'),
              lineLimit(1),
              padding({ horizontal: 18 }),
              frame({ minHeight: 44 }),
              fill(colors.primary, 22),
            ]}
          >
            {props.ride}
          </Text>
        </Link>
      </HStack>
      {props.rows.map((row) => (
        <HStack
          key={`${row.title} ${row.detail}`}
          spacing={8}
          modifiers={[
            padding({ horizontal: 12 }),
            frame({ maxWidth: Infinity, maxHeight: Infinity }),
            fill(colors.muted, 14),
            accessibilityElement('combine'),
          ]}
        >
          <Text
            modifiers={[
              font({ textStyle: 'footnote', weight: 'bold' }),
              ink(colors.foreground, 'primary'),
              ...oneLine,
            ]}
          >
            {row.title}
          </Text>
          <Spacer minLength={0} />
          <Text
            modifiers={[
              font({ textStyle: 'footnote', weight: 'semibold' }),
              toneInk(row),
              ...oneLine,
            ]}
          >
            {row.detail}
          </Text>
        </HStack>
      ))}
    </VStack>
  )
}

export const bikeTile = createWidget<BikeTileProps>('Moto', BikeTile)
