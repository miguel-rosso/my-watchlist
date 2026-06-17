import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { AppHeader } from '@/components/layout/app-header';
import { TabBar } from '@/components/layout/tab-bar';

// Bottom tabs with a custom floating glass tab bar; the three screens are thin routes.
//
// `detachInactiveScreens` drops the native views of blurred tabs to save memory. We deliberately do
// NOT set `freezeOnBlur`: it wraps blurred screens in react-freeze (Suspense), which tears down their
// effects — including Uniwind's `useCSSVariable` theme subscription (see `use-theme-colors.ts`). A
// frozen tab then misses the theme-change notification and, on resume, re-subscribes WITHOUT
// re-reading, so it stays stuck on the old colors (Search/Favorites stayed dark in light mode — only
// in release builds, where the freeze actually engages). Keeping the subscription live costs one
// cheap virtualized re-render per 5s market tick, which the React Compiler + list virtualization absorb.
export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        detachInactiveScreens
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <TabBar {...props} />}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="search" />
        <Tabs.Screen name="favorites" />
      </Tabs>
      {/* Persistent header overlay — one instance for all three tabs, painted above screen content.
          Detail/Profile/Login are root-Stack siblings of this group, so they never show it. */}
      <AppHeader />
    </View>
  );
}
