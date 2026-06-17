import { Tabs } from 'expo-router';

import { TabBar } from '@/components/layout/tab-bar';

// Bottom tabs with a custom floating glass tab bar. The three screens are thin
// routes that each render their View.
//
// PERF: `detachInactiveScreens` + `freezeOnBlur` stop blurred tabs from re-rendering
// on every 5s market tick (and pause their off-screen animation loops). On native,
// freezeOnBlur is a no-op unless detachInactiveScreens is enabled, so both are needed.
// Frozen screens render their last frame and resume instantly on focus.
export default function TabsLayout() {
  return (
    <Tabs
      detachInactiveScreens
      screenOptions={{ headerShown: false, freezeOnBlur: true }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="favorites" />
    </Tabs>
  );
}
