import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Watch CTA — gold-gradient "add" / outlined neg "remove", inline at the foot of the scroll.
export function WatchCta({ inWatch, addLabel, removeLabel, onPress }: { inWatch: boolean; addLabel: string; removeLabel: string; onPress: () => void }) {
  const colors = useThemeColors();
  if (inWatch) {
    return (
      <PressableScale
        onPress={onPress}
        style={{ height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}
      >
        <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 15, color: colors.error }}>{removeLabel}</Text>
      </PressableScale>
    );
  }
  return (
    <PressableScale onPress={onPress} style={{ height: 52, borderRadius: 14, overflow: 'hidden' }}>
      <LinearGradient colors={[colors.goldLight, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 15, color: colors.onPrimary }}>{addLabel}</Text>
      </View>
    </PressableScale>
  );
}
