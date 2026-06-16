import { Tabs } from 'expo-router';

import { TabBar } from '@/components/tab-bar';

// Bottom tabs with a custom floating glass tab bar. The three screens are thin
// routes that each render their View.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="favorites" />
    </Tabs>
  );
}
