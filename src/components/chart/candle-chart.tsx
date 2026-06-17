import { Fragment } from 'react';
import Svg, { Circle, Line, Rect } from 'react-native-svg';

import type { OhlcBar } from '@/models/domain/instrument';
import { useThemeColors } from '@/theme/use-theme-colors';
import { buildCandles } from '@/utils/chart';

// Candle + volume mode of the detail chart. Geometry from buildCandles(). Same 320×148 price area as the line
// chart, volume bars below (viewBox to 186). Optional scrub index draws the shared crosshair (dashed line + dot
// on the close).
export function CandleChart({
  bars,
  volumes,
  height = 186,
  scrubIdx = null,
}: {
  bars: OhlcBar[];
  volumes: number[];
  height?: number;
  scrubIdx?: number | null;
}) {
  const colors = useThemeColors();
  const candles = buildCandles(bars, volumes);
  if (candles.length === 0) return null;
  const showScrub = scrubIdx != null && scrubIdx >= 0 && scrubIdx < candles.length;
  const sc = showScrub ? candles[scrubIdx as number] : null;
  const scrubX = sc ? +sc.wx : 0;
  const scrubY = sc ? +sc.cy : 0;

  return (
    <Svg viewBox="0 0 320 186" width="100%" height={height} style={{ overflow: 'visible' }}>
      {candles.map((c, i) => (
        <Fragment key={i}>
          <Line x1={c.wx} y1={c.wTop} x2={c.wx} y2={c.wBot} stroke={c.col} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <Rect x={c.bx} y={c.byTop} width={c.bw} height={c.byH} rx={0.6} fill={c.col} />
          <Rect x={c.bx} y={c.vy} width={c.bw} height={c.vh} rx={0.6} fill={c.volCol} />
        </Fragment>
      ))}
      {sc ? (
        <>
          <Line x1={scrubX} y1={0} x2={scrubX} y2={148} stroke={colors.onSurfaceFaint} strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          <Circle cx={scrubX} cy={scrubY} r={6} fill={sc.col} opacity={0.2} />
          <Circle cx={scrubX} cy={scrubY} r={3.6} fill={sc.col} stroke={colors.background} strokeWidth={1.5} />
        </>
      ) : null}
    </Svg>
  );
}
