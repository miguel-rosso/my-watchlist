import { CandlestickChart, LineChart } from 'lucide-react-native';
import { ActivityIndicator, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { CandleChart } from '@/components/chart/candle-chart';
import { DetailChart } from '@/components/chart/detail-chart';
import { GlowBlob } from '@/components/decoration/glow-backdrop';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Instrument, Range } from '@/models/domain/instrument';
import { CHART_NEG, CHART_POS, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import type { Candle } from '@/utils/chart';
import { fmtNum } from '@/utils/format';

type DetailChartFrameProps = {
  instrument: Instrument;
  width: number;
  series: number[] | undefined;
  loading: boolean;
  chartError: boolean;
  onRetry: () => void;
  errLabel: string;
  retryLabel: string;
  range: Range;
  up: boolean;
  chartType: 'line' | 'candle';
  setChartType: (type: 'line' | 'candle') => void;
  scrubIdx: number | null;
  setLabelW: (w: number) => void;
  labelW: number;
  scrubbing: boolean;
  dateLabel: string | null;
  scrubCandle: Candle | null;
  scrubLabelLeft: number;
  chartHeight: number;
  locale: string;
  pan: ReturnType<typeof Gesture.Pan>;
};

// Full chart frame — full-bleed (8px wider each side than the 22-padded content). Glow, toggle,
// OHLC chip and scrub label float over it; the SVG sits inset 18 top / 14 sides.
export function DetailChartFrame({
  instrument,
  width,
  series,
  loading,
  chartError,
  onRetry,
  errLabel,
  retryLabel,
  range,
  up,
  chartType,
  setChartType,
  scrubIdx,
  setLabelW,
  labelW,
  scrubbing,
  dateLabel,
  scrubCandle,
  scrubLabelLeft,
  chartHeight,
  locale,
  pan,
}: DetailChartFrameProps) {
  const colors = useThemeColors();
  return (
    <View style={{ position: 'relative', marginHorizontal: -22 }}>
      {/* soft sentiment glow behind the chart */}
      <View style={{ position: 'absolute', top: 40, left: 0, right: 0, alignItems: 'center', zIndex: 0 }} pointerEvents="none">
        <GlowBlob color={up ? CHART_POS : CHART_NEG} size={Math.round(width * 0.62)} height={96} opacity={0.16} />
      </View>

      {/* line / candle toggle group (single border on the group; buttons are borderless) */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 16,
          zIndex: 4,
          flexDirection: 'row',
          gap: 3,
          padding: 3,
          borderRadius: 10,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <ChartTypeButton active={chartType === 'line'} Icon={LineChart} onPress={() => setChartType('line')} />
        <ChartTypeButton active={chartType === 'candle'} Icon={CandlestickChart} onPress={() => setChartType('candle')} />
      </View>

      {/* OHLC read-out (candle scrub), floating top-left over the chart */}
      {scrubCandle ? (
        <View
          style={{
            position: 'absolute',
            top: 26,
            left: 18,
            zIndex: 5,
            flexDirection: 'row',
            gap: 11,
            paddingVertical: 6,
            paddingHorizontal: 11,
            borderRadius: 9,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: '#000',
            shadowOpacity: 0.6,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
          }}
        >
          {(['o', 'h', 'l', 'c'] as const).map((k) => {
            const valColor =
              k === 'o' ? colors.onSurface : k === 'h' ? colors.success : k === 'l' ? colors.error : scrubCandle.up ? colors.success : colors.error;
            return (
              <View key={k} style={{ flexDirection: 'row', gap: 4 }}>
                <Text style={{ fontFamily: fonts.grotesk.regular, fontSize: 11, color: colors.onSurfaceFaint }}>{k.toUpperCase()}</Text>
                <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 11, color: valColor, fontVariant: ['tabular-nums'] }}>
                  {fmtNum(scrubCandle[k], instrument.dp, locale)}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* floating scrub date label, centered on the crosshair */}
      {scrubbing && dateLabel ? (
        <View
          onLayout={(e) => setLabelW(e.nativeEvent.layout.width)}
          style={{
            position: 'absolute',
            top: 2,
            left: scrubLabelLeft,
            transform: [{ translateX: -labelW / 2 }],
            zIndex: 5,
            paddingVertical: 3,
            paddingHorizontal: 8,
            borderRadius: 7,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 11, color: colors.onSurfaceMuted }}>{dateLabel}</Text>
        </View>
      ) : null}

      {/* chart SVG + scrub gesture (inset 18 top / 14 sides within the full-bleed frame) */}
      <GestureDetector gesture={pan}>
        <View style={{ marginTop: 18, marginHorizontal: 14, height: chartHeight, zIndex: 1 }} collapsable={false}>
          {loading ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator color={colors.onSurfaceFaint} />
            </View>
          ) : chartError ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 13, color: colors.onSurfaceFaint }}>{errLabel}</Text>
              <PressableScale
                onPress={onRetry}
                style={{ paddingVertical: 7, paddingHorizontal: 16, borderRadius: 9, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border }}
              >
                <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 13, color: colors.primary }}>{retryLabel}</Text>
              </PressableScale>
            </View>
          ) : chartType === 'line' ? (
            <DetailChart series={series ?? []} up={up} height={chartHeight} scrubIdx={scrubIdx} animateKey={`${instrument.id}:${range}`} />
          ) : (
            <CandleChart bars={instrument.candles?.[range] ?? []} volumes={instrument.volumes?.[range] ?? []} height={chartHeight} scrubIdx={scrubIdx} />
          )}
        </View>
      </GestureDetector>
    </View>
  );
}

function ChartTypeButton({ active, Icon, onPress }: { active: boolean; Icon: typeof LineChart; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      style={{
        width: 32,
        height: 24,
        borderRadius: 7,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? colors.surfaceContainer : 'transparent',
      }}
    >
      <Icon size={15} color={active ? colors.primary : colors.onSurfaceFaint} strokeWidth={2.2} />
    </PressableScale>
  );
}
