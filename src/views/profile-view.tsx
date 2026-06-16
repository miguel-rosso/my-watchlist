import { Text, View } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Placeholder — built out in section 0009 (profile + language + appearance).
export function ProfileView() {
  const colors = useThemeColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, color: colors.onSurface }}>Profile</Text>
    </View>
  );
}
