import { Text, View } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Placeholder — built out in section 0007 (favorites tab).
export function FavoritesView() {
  const colors = useThemeColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, color: colors.onSurface }}>Favorites</Text>
    </View>
  );
}
