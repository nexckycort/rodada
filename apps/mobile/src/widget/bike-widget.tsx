import { type Palette, Radius, Spacing } from '@rodada/theme'
import {
  type ColorProp,
  FlexWidget,
  TextWidget,
} from 'react-native-android-widget'
import { strings } from '../i18n/strings'
import type { WidgetRow } from './rows'

const BOLD = 'Manrope-Bold'

const MEDIUM = 'Manrope-SemiBold'

const ink = (hex: string): ColorProp => `#${hex.slice(1)}`

export function BikeWidget({
  colors,
  title,
  detail,
  rows,
}: {
  colors: Palette
  title: string
  detail: string
  rows: readonly WidgetRow[]
}) {
  'use no memo'
  return (
    <FlexWidget
      clickAction='OPEN_APP'
      accessibilityLabel={[
        title,
        detail,
        ...rows.map((row) => `${row.title}: ${row.detail}`),
      ].join('. ')}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        flexGap: Spacing.sm,
        padding: Spacing.md,
        borderRadius: Radius.xl,
        backgroundColor: ink(colors.card),
      }}
    >
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: Spacing.sm,
        }}
      >
        <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
          <TextWidget
            text={title}
            maxLines={1}
            truncate='END'
            style={{
              fontSize: 16,
              fontFamily: BOLD,
              color: ink(colors.foreground),
            }}
          />
          <TextWidget
            text={detail}
            maxLines={1}
            truncate='END'
            style={{
              fontSize: 13,
              fontFamily: MEDIUM,
              color: ink(colors.mutedForeground),
            }}
          />
        </FlexWidget>
        <FlexWidget
          clickAction='OPEN_URI'
          clickActionData={{ uri: 'rodada://record' }}
          accessibilityLabel={strings.home.actions.ride}
          style={{
            height: 48,
            paddingHorizontal: Spacing.lg,
            borderRadius: Radius.xl,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: ink(colors.primary),
          }}
        >
          <TextWidget
            text={strings.home.actions.ride}
            style={{
              fontSize: 15,
              fontFamily: BOLD,
              color: ink(colors.primaryForeground),
            }}
          />
        </FlexWidget>
      </FlexWidget>
      {rows.map((row) => (
        <FlexWidget
          key={row.title}
          style={{
            flex: 1,
            width: 'match_parent',
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: Spacing.md,
            borderRadius: Radius.lg,
            backgroundColor: ink(colors.muted),
          }}
        >
          <TextWidget
            text={row.title}
            maxLines={1}
            truncate='END'
            style={{
              fontSize: 14,
              fontFamily: BOLD,
              color: ink(colors.foreground),
              marginRight: Spacing.sm,
            }}
          />
          <FlexWidget style={{ flex: 1, alignItems: 'flex-end' }}>
            <TextWidget
              text={row.detail}
              maxLines={1}
              truncate='END'
              style={{
                fontSize: 13,
                fontFamily: MEDIUM,
                color: ink(toneColor(row.tone, colors)),
              }}
            />
          </FlexWidget>
        </FlexWidget>
      ))}
    </FlexWidget>
  )
}

const toneColor = (tone: WidgetRow['tone'], colors: Palette) => {
  if (tone === 'late') return colors.destructive
  return tone === 'soon' ? colors.warning : colors.mutedForeground
}
