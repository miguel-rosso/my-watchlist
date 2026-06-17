import { Tabs } from 'expo-router';
import { Search, Star, TrendingUp } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStrings } from '@/i18n/use-strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { GlassBar } from '@/components/layout/glass-bar';
import { PressableScale } from '@/components/ui/pressable-scale';

// Floating frosted tab bar: Watchlist / Search / Favorites. Active = gold; the
// favorites star fills when active. Driven by the navigator state (the router owns
// the active tab); GlassBar gives the blur + top hairline border.
const META: Record<string, { key: 'tWatchlist' | 'tSearch' | 'tFav'; Icon: typeof TrendingUp }> = {
  index: { key: 'tWatchlist', Icon: TrendingUp },
  search: { key: 'tSearch', Icon: Search },
  favorites: { key: 'tFav', Icon: Star },
};

// expo-router SDK 56 vendors bottom-tabs and doesn't re-export BottomTabBarProps from
// its root, so we derive the prop type from the Tabs navigator's own `tabBar` prop.
type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export function TabBar({ state, navigation }: TabBarProps) {
  const colors = useThemeColors();
  const { t } = useStrings();
  const insets = useSafeAreaInsets();
  const bottomPad = insets.bottom || 12;

  return (
    <GlassBar solid style={[styles.bar, { borderTopColor: colors.border }]}>
      <View style={{ flexDirection: 'row', paddingTop: 14, paddingBottom: bottomPad, height: 64 + bottomPad }}>
        {state.routes.map((route, i) => {
          const m = META[route.name];
          if (!m) return null;
          const focused = state.index === i;
          const color = focused ? colors.primary : colors.onSurfaceFaint;
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name as never);
          };
          return (
            <PressableScale key={route.key} onPress={onPress} style={styles.item}>
              <m.Icon
                size={23}
                color={color}
                strokeWidth={1.8}
                fill={route.name === 'favorites' && focused ? color : 'transparent'}
              />
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 10.5, letterSpacing: 0.21, color }}>{t[m.key]}</Text>
            </PressableScale>
          );
        })}
      </View>
    </GlassBar>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1 },
  item: { flex: 1, alignItems: 'center', gap: 5 },
});
