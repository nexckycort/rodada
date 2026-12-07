import { NativeTabs } from 'expo-router/native-tabs'
import { strings } from '../../i18n/strings'
import { useColors } from '../../theme/use-theme'

export default function TabsLayout() {
  const colors = useColors()
  return (
    <NativeTabs
      backgroundColor={colors.card}
      labelVisibilityMode='labeled'
      tintColor={colors.primary}
      iconColor={{ default: colors.mutedForeground, selected: colors.primary }}
      indicatorColor={colors.primarySubtle}
      labelStyle={{
        default: { color: colors.mutedForeground },
        selected: { color: colors.foreground },
      }}
    >
      <NativeTabs.Trigger name='index'>
        <NativeTabs.Trigger.Label>
          {strings.common.tabs.record}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf='record.circle' md='radio_button_checked' />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name='history'>
        <NativeTabs.Trigger.Label>
          {strings.common.tabs.history}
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
          {strings.common.tabs.settings}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf='gearshape' md='settings' />
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
