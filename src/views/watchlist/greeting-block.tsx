import { Text, View } from 'react-native';

import type { Strings } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { dateLine, greetingKey } from '@/utils/format';

// Date + greeting that cross-fades on scroll. The theme toggle + profile avatar that used to sit here
// on the right now live in the persistent AppHeader (src/components/layout/app-header.tsx).
export function GreetingBlock({ t, locale }: { t: Strings; locale: string }) {
  const colors = useThemeColors();
  return (
    <View style={{ marginTop: 14, marginBottom: 4 }}>
      <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 13, color: colors.onSurfaceFaint, textTransform: 'capitalize' }}>
        {dateLine(locale)}
      </Text>
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface, marginTop: 4 }}>
        {t[greetingKey()]}
      </Text>
    </View>
  );
}
