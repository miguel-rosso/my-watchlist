import { Compass } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Skeleton } from '@/components/feedback/skeleton';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import { fonts, radius } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

export function WatchlistEmpty({ t, onBrowse }: { t: Strings; onBrowse: () => void }) {
  const colors = useThemeColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 56, gap: 8 }}>
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface }}>{t.wlEmptyT}</Text>
      <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 13.5, color: colors.onSurfaceFaint, textAlign: 'center', maxWidth: 260 }}>
        {t.wlEmptyS}
      </Text>
      <PressableScale
        onPress={onBrowse}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingVertical: 11, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}
      >
        <Compass size={16} color={colors.primary} strokeWidth={1.8} />
        <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14, color: colors.primary }}>{t.browse}</Text>
      </PressableScale>
    </View>
  );
}

export function WatchlistError({ t, onRetry }: { t: Strings; onRetry: () => void }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 30, paddingTop: insets.top }}>
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 19, color: colors.onSurface, textAlign: 'center' }}>{t.errT}</Text>
      <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 14, color: colors.onSurfaceFaint, textAlign: 'center', marginTop: 10, maxWidth: 300 }}>
        {t.errS}
      </Text>
      <PressableScale onPress={onRetry} style={{ marginTop: 22, borderRadius: 14, overflow: 'hidden', paddingVertical: 14, paddingHorizontal: 30, backgroundColor: colors.primary }}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 15, color: colors.onPrimary }}>{t.tryAgain}</Text>
      </PressableScale>
    </View>
  );
}

export function WatchlistSkeleton() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 40, paddingHorizontal: 22 }}>
      <Skeleton style={{ width: 160, height: 18, borderRadius: 6, marginTop: 10 }} />
      <Skeleton style={{ width: 200, height: 26, borderRadius: 8, marginTop: 10 }} />
      <Skeleton style={{ width: '100%', height: 150, borderRadius: radius.card, marginTop: 18 }} />
      <Skeleton style={{ width: 220, height: 30, borderRadius: 10, marginTop: 18 }} />
      <View style={{ marginTop: 16, gap: 18 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Skeleton style={{ width: 42, height: 42, borderRadius: 21 }} />
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton style={{ width: '55%', height: 14, borderRadius: 5 }} />
              <Skeleton style={{ width: '35%', height: 11, borderRadius: 5 }} />
            </View>
            <Skeleton style={{ width: 60, height: 22, borderRadius: 6 }} />
          </View>
        ))}
      </View>
    </View>
  );
}
