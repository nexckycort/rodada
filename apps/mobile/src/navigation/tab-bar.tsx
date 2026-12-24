import { useRouter } from 'expo-router'
import type { BottomTabBarProps } from 'expo-router/js-tabs'
import type { SymbolViewProps } from 'expo-symbols'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '../components/ui/icon'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { createStyles, useColors } from '../theme/use-theme'

type TabIcon = {
  readonly idle: SymbolViewProps['name']
  readonly focused: SymbolViewProps['name']
}

const ICONS: Record<string, TabIcon | undefined> = {
  index: {
    idle: { ios: 'house', android: 'home', web: 'home' },
    focused: { ios: 'house.fill', android: 'home', web: 'home' },
  },
  history: {
    idle: { ios: 'map', android: 'route', web: 'route' },
    focused: { ios: 'map.fill', android: 'route', web: 'route' },
  },
  bike: {
    idle: { ios: 'motorcycle', android: 'two_wheeler', web: 'two_wheeler' },
    focused: {
      ios: 'motorcycle.fill',
      android: 'two_wheeler',
      web: 'two_wheeler',
    },
  },
  settings: {
    idle: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
    focused: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
  },
}

const RECORD_POSITION = 2

export function TabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const styles = useStyles()
  const tabs = state.routes.map((route, index) => (
    <TabButton
      key={route.key}
      icon={ICONS[route.name]}
      label={descriptors[route.key]?.options.title ?? route.name}
      focused={state.index === index}
      onPress={() => {
        const event = emitter.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        })
        if (state.index !== index && !event.defaultPrevented)
          navigateToTab(route.key)
      }}
    />
  ))
  return (
    <View
      accessibilityRole='tablist'
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space.sm) }]}
    >
      {tabs.slice(0, RECORD_POSITION)}
      <RecordButton />
      {tabs.slice(RECORD_POSITION)}
    </View>
  )
}

function TabButton({
  icon,
  label,
  focused,
  onPress,
}: {
  icon: TabIcon | undefined
  label: string
  focused: boolean
  onPress: () => void
}) {
  const styles = useStyles()
  const colors = useColors()
  const tint = focused ? colors.primary : colors.mutedForeground
  return (
    <Pressable
      accessibilityRole='tab'
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      android_ripple={{ color: colors.pressed, borderless: true, radius: 36 }}
      onPress={onPress}
      style={styles.tab}
    >
      {icon ? (
        <Icon
          name={focused ? icon.focused : icon.idle}
          size={24}
          weight={focused ? 'bold' : 'regular'}
          tintColor={tint}
        />
      ) : null}
      <Text numberOfLines={1} style={[styles.label, { color: tint }]}>
        {label}
      </Text>
    </Pressable>
  )
}

function RecordButton() {
  const styles = useStyles()
  const colors = useColors()
  const { push } = useRouter()
  const recording = useRecorder((state) => state.status !== 'idle')
  const label = recording
    ? strings.recording.backToRide
    : strings.home.actions.ride
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={label}
      onPress={() => push('/record')}
      style={styles.tab}
    >
      {({ pressed }) => (
        <>
          <View
            style={[
              styles.record,
              recording ? styles.recording : null,
              pressed ? styles.pressed : null,
            ]}
          >
            <Icon
              name={
                recording
                  ? {
                      ios: 'record.circle',
                      android: 'radio_button_checked',
                      web: 'radio_button_checked',
                    }
                  : {
                      ios: 'play.fill',
                      android: 'play_arrow',
                      web: 'play_arrow',
                    }
              }
              size={26}
              weight='bold'
              tintColor={
                recording
                  ? colors.destructiveForeground
                  : colors.primaryForeground
              }
            />
          </View>
          <Text numberOfLines={1} style={[styles.label, styles.recordLabel]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  )
}

const useStyles = createStyles((colors) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: space.sm,
    paddingHorizontal: space.xs,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  tab: {
    flex: 1,
    minHeight: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
  },
  label: { ...font.label, fontSize: 11, lineHeight: 15 },
  record: {
    width: 56,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recording: { backgroundColor: colors.destructive },
  pressed: { opacity: 0.8, transform: [{ scale: 0.95 }] },
  recordLabel: { color: colors.foreground, fontWeight: '700' },
}))
