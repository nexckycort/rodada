import { useRouter } from 'expo-router'
import { NativeTabs } from 'expo-router/native-tabs'
import { SymbolView } from 'expo-symbols'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { font, radius } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { createStyles, useColors } from '../../theme/use-theme'

export default function TabsLayout() {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  const styles = useStyles()
  const { push } = useRouter()
  const [recordPressed, setRecordPressed] = useState(false)
  return (
    <View style={styles.tabs}>
      <NativeTabs
        backgroundColor={colors.card}
        labelVisibilityMode='labeled'
        tintColor={colors.primary}
        iconColor={{
          default: colors.mutedForeground,
          selected: colors.primary,
        }}
        indicatorColor={colors.primarySubtle}
        labelStyle={{
          default: {
            color: colors.mutedForeground,
            fontFamily: font.label.fontFamily,
          },
          selected: {
            color: colors.foreground,
            fontFamily: font.label.fontFamily,
          },
        }}
      >
        <NativeTabs.Trigger name='index'>
          <NativeTabs.Trigger.Label>
            {strings.common.tabs.home}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf='house' md='home' />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name='history'>
          <NativeTabs.Trigger.Label>
            {strings.common.tabs.rides}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf='clock.arrow.circlepath' md='history' />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name='bike'>
          <NativeTabs.Trigger.Label>
            {strings.common.tabs.bike}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf='motorcycle' md='two_wheeler' />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name='settings'>
          <NativeTabs.Trigger.Label>
            {strings.common.tabs.more}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf='ellipsis' md='apps' />
        </NativeTabs.Trigger>
      </NativeTabs>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={strings.home.actions.ride}
        onPress={() => push('/record')}
        onPressIn={() => setRecordPressed(true)}
        onPressOut={() => setRecordPressed(false)}
        style={[
          styles.play,
          {
            bottom: insets.bottom + 12,
            transform: [{ scale: recordPressed ? 0.92 : 1 }],
          },
        ]}
      >
        <SymbolView
          name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
          size={26}
          tintColor={colors.primaryForeground}
        />
      </Pressable>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  tabs: { flex: 1, backgroundColor: colors.card },
  play: {
    position: 'absolute',
    alignSelf: 'center',
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.background,
    shadowColor: colors.shadow,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
}))
