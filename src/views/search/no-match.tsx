import { Search as SearchIcon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import type { Strings } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

export function NoMatch({ t }: { t: Strings }) {
  const colors = useThemeColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20, gap: 12 }}>
      <SearchIcon size={42} color={colors.onSurfaceFaint} strokeWidth={1.4} />
      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 16, color: colors.onSurface }}>{t.noMatchT}</Text>
      <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 13.5, color: colors.onSurfaceMuted, textAlign: 'center' }}>
        {t.noMatchS}
      </Text>
    </View>
  );
}
