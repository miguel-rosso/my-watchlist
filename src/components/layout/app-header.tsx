import { useRouter } from 'expo-router';
import { Moon, Sun } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileAvatar } from '@/components/data-display/profile-avatar';
import { GlassBar } from '@/components/layout/glass-bar';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useSettingsActions, useTheme } from '@/state/hooks/use-settings';
import { layout } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Persistent top bar across the three tabs, mounted once in (tabs)/_layout.tsx as an absolute overlay.
// Minimal by design: theme toggle + profile avatar, right-aligned; each screen keeps its own large
// title/greeting, which scrolls behind this bar. Not shown on Detail/Profile/Login (those are
// root-Stack siblings of the tabs group). Reads theme + actions via atomic hooks, the same way GlassBar
// consumes useTheme — two controls don't warrant a ViewModel.
export function AppHeader() {
  const colors = useThemeColors();
  const theme = useTheme();
  const { toggleTheme } = useSettingsActions();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    // `solid` paints the bar in `colors.background`, so it blends into the screen with no seam/border.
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
          justifyContent: 'flex-end',
          gap: 10,
          paddingHorizontal: 22,
        }}
      >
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
    </GlassBar>
  );
}
