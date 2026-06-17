import { Moon, Sun } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { ProfileAvatar } from '@/components/data-display/profile-avatar';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { dateLine, greetingKey } from '@/utils/format';

export function GreetingBlock({
  t,
  locale,
  theme,
  onToggleTheme,
  onProfile,
}: {
  t: Strings;
  locale: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onProfile: () => void;
}) {
  const colors = useThemeColors();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 14, marginBottom: 4 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 13, color: colors.onSurfaceFaint, textTransform: 'capitalize' }}>
          {dateLine(locale)}
        </Text>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface, marginTop: 4 }}>
          {t[greetingKey()]}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <PressableScale
          onPress={onToggleTheme}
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
        <PressableScale onPress={onProfile}>
          <ProfileAvatar size={40} />
        </PressableScale>
      </View>
    </View>
  );
}
