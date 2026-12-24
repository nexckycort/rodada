import { useEffect, useRef } from 'react'
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from 'react-native'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'

export type Tab = keyof typeof strings.garage.tabs

export const TABS: readonly Tab[] = [
  'overview',
  'care',
  'fuel',
  'costs',
  'documents',
]

const PEEK = 72

export function TabRow({
  value,
  onChange,
}: {
  value: Tab
  onChange: (tab: Tab) => void
}) {
  const styles = useStyles()
  const scroller = useRef<ScrollViewInstance>(null)
  const offsets = useRef(new Map<Tab, number>())
  useEffect(() => {
    scroller.current?.scrollTo({
      x: Math.max(0, (offsets.current.get(value) ?? 0) - PEEK),
    })
  }, [value])
  return (
    <View style={styles.tabRow}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole='tablist'
        contentContainerStyle={styles.tabs}
      >
        {TABS.map((candidate) => (
          <Pressable
            key={candidate}
            accessibilityRole='tab'
            accessibilityState={{ selected: candidate === value }}
            onLayout={(event) =>
              offsets.current.set(candidate, event.nativeEvent.layout.x)
            }
            onPress={() => onChange(candidate)}
            style={[
              styles.tab,
              candidate === value ? styles.tabSelected : null,
            ]}
          >
            <Text
              style={[
                styles.tabLabel,
                candidate === value ? styles.tabLabelSelected : null,
              ]}
            >
              {strings.garage.tabs[candidate]}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  tabRow: { backgroundColor: colors.background, paddingVertical: space.sm },
  tabs: { gap: space.sm, paddingHorizontal: space.lg },
  tab: {
    minHeight: MIN_TOUCH - space.xs,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: radius.full,
    backgroundColor: colors.muted,
  },
  tabSelected: { backgroundColor: colors.foreground },
  tabLabel: { ...font.label, fontSize: 14, color: colors.foreground },
  tabLabelSelected: { color: colors.background },
}))
