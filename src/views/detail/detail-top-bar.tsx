import { useRouter } from 'expo-router';
import { Bell, ChevronLeft, Star } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassBar } from '@/components/layout/glass-bar';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Instrument } from '@/models/domain/instrument';
import type { PriceAlert } from '@/state/slices/alerts.slice';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';

type DetailTopBarProps = {
  instrument: Instrument;
  alert: PriceAlert | undefined;
  isFav: boolean;
  openAlertSheet: (id: string) => void;
  toggleFav: (id: string) => void;
};

// Sticky top bar — back + symbol on the left, alert + fav on the right.
export function DetailTopBar({ instrument, alert, isFav, openAlertSheet, toggleFav }: DetailTopBarProps) {
  const colors = useThemeColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // 38×38 rounded chrome shared by the three header buttons (back / alert / fav).
  const headerBtnStyle = {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  } as const;

  return (
    <GlassBar solid style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: colors.divider }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <PressableScale onPress={() => router.back()} style={headerBtnStyle}>
            <ChevronLeft size={20} color={colors.onSurface} strokeWidth={2} />
          </PressableScale>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 14, letterSpacing: 0.28, color: colors.onSurfaceMuted }}>{instrument.symbol}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <PressableScale onPress={() => openAlertSheet(instrument.id)} style={headerBtnStyle}>
            <Bell size={18} color={alert ? colors.primary : colors.onSurfaceMuted} fill={alert ? colors.primary : 'transparent'} strokeWidth={1.7} />
          </PressableScale>
          <PressableScale
            onPress={() => {
              selectHaptic();
              toggleFav(instrument.id);
            }}
            style={headerBtnStyle}
          >
            <Star size={19} color={isFav ? colors.primary : colors.onSurfaceMuted} fill={isFav ? colors.primary : 'transparent'} strokeWidth={1.5} />
          </PressableScale>
        </View>
      </View>
    </GlassBar>
  );
}
