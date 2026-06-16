import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// The user's gold-gradient avatar ("A"). Used in the greeting and on the profile screen.
export function ProfileAvatar({ size = 40 }: { size?: number }) {
  const colors = useThemeColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient colors={[colors.goldLight, colors.goldDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: size * 0.4, color: colors.onPrimary }}>A</Text>
    </View>
  );
}
