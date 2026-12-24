import { type BottomTabBarProps, Tabs } from 'expo-router/js-tabs'
import { strings } from '../../i18n/strings'
import { TabBar } from '../../navigation/tab-bar'

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={renderTabBar}>
      <Tabs.Screen name='index' options={{ title: strings.common.tabs.home }} />
      <Tabs.Screen
        name='history'
        options={{ title: strings.common.tabs.rides }}
      />
      <Tabs.Screen name='bike' options={{ title: strings.common.tabs.bike }} />
      <Tabs.Screen
        name='settings'
        options={{ title: strings.common.tabs.more }}
      />
    </Tabs>
  )
}

const renderTabBar = (props: BottomTabBarProps) => <TabBar {...props} />
