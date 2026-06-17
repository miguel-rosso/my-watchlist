import { usePathname, useRouter } from 'expo-router';
import { Moon, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileAvatar } from '@/components/data-display/profile-avatar';
import { GlassBar } from '@/components/layout/glass-bar';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useStrings } from '@/i18n/use-strings';
import { useSettingsActions, useTheme } from '@/state/hooks/use-settings';
import { fonts, layout } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Persistent top bar across the three tabs, mounted once in (tabs)/_layout.tsx as an absolute overlay.
// Left: the active tab's name (Watchlist/Search/Favorites). Right: theme toggle + profile avatar.
// `solid` paints it in the background colour so it blends in with no seam. Not shown on
// Detail/Profile/Login (root-Stack siblings of the tabs group). Reads theme/lang/actions via atomic
// hooks, like GlassBar — two controls don't warrant a VM.
export function AppHeader() {
  const colors = useThemeColors();
  const theme = useTheme();
  const { toggleTheme } = useSettingsActions();
  const { t } = useStrings();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  // The title tracks the active TAB. On a pushed route (detail/profile sit over the tabs) we keep the
  // last tab's title instead of blanking it, so it's already correct when that screen is dismissed —
  // otherwise usePathname reports the pushed route and the title would pop in late on the way back.
  const tabTitle =
    pathname === '/search'
      ? t.search
      : pathname === '/favorites'
        ? t.favorites
        : pathname === '/detail' || pathname === '/profile'
          ? null
          : t.tWatchlist;
  const [title, setTitle] = useState(tabTitle ?? '');
  if (tabTitle !== null && tabTitle !== title) setTitle(tabTitle);

  return (
    <GlassBar
      solid
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingTop: insets.top,
      }}
    >
      <View
        style={{
          height: layout.headerBar,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 22,
        }}
      >
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontFamily: fonts.grotesk.bold, fontSize: 20, letterSpacing: -0.3, color: colors.onSurface }}
        >
          {title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <PressableScale
            testID="app-header-theme-toggle"
            onPress={toggleTheme}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {theme === 'dark' ? (
              <Sun size={19} color={colors.onSurfaceMuted} strokeWidth={1.8} />
            ) : (
              <Moon size={19} color={colors.onSurfaceMuted} strokeWidth={1.8} />
            )}
          </PressableScale>
          <PressableScale testID="app-header-avatar" onPress={() => router.push('/profile')}>
            <ProfileAvatar size={40} />
          </PressableScale>
        </View>
      </View>
    </GlassBar>
  );
}
