import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// The user's gold-gradient avatar ("A"). Used in the watchlist greeting (small) and on
// the profile screen (84, elevated). The prototype's gradient is gold -> goldDeep; the
// profile mark renders a fixed 32px "A" with a drop shadow.
export function ProfileAvatar({ size = 40, elevated = false }: { size?: number; elevated?: boolean }) {
  const colors = useThemeColors();
  const fontSize = size >= 70 ? 32 : size * 0.4;

  const inner = (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient colors={[colors.primary, colors.goldDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize, color: colors.onPrimary }}>A</Text>
    </View>
  );

  if (!elevated) return inner;
  // Outer wrapper carries the drop shadow (the inner clips the gradient with overflow).
  return (
    <View
      style={{
        borderRadius: size / 2,
        ...Platform.select({
          ios: { shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 14, shadowOffset: { width: 0, height: 12 } },
          android: { elevation: 10 },
        }),
      }}
    >
      {inner}
    </View>
  );
}
