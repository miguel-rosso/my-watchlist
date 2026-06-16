import { Fragment } from 'react';
import Svg, { Line, Rect } from 'react-native-svg';

import { buildCandles } from '@/utils/chart';

// Candle + volume mode of the detail chart. Pure SVG; geometry from buildCandles().
// Same 320×148 price area as the line chart, volume bars below (viewBox to 186). An
// optional scrub index draws a crosshair to mark the read-out candle.
export function CandleChart({
  series,
  height = 186,
  scrubIdx = null,
}: {
  series: number[];
  height?: number;
  scrubIdx?: number | null;
}) {
  const candles = buildCandles(series);
  const showScrub = scrubIdx != null && scrubIdx >= 0 && scrubIdx < candles.length;
  const scrubX = showScrub ? +candles[scrubIdx as number].wx : 0;

  return (
    <Svg viewBox="0 0 320 186" width="100%" height={height} style={{ overflow: 'visible' }}>
      {candles.map((c, i) => (
        <Fragment key={i}>
          <Line x1={c.wx} y1={c.wTop} x2={c.wx} y2={c.wBot} stroke={c.col} strokeWidth={1} />
          <Rect x={c.bx} y={c.byTop} width={c.bw} height={c.byH} rx={0.6} fill={c.col} />
          <Rect x={c.bx} y={c.vy} width={c.bw} height={c.vh} rx={0.6} fill={c.volCol} />
        </Fragment>
      ))}
      {showScrub ? (
        <Line x1={scrubX} y1={2} x2={scrubX} y2={148} stroke="#ffffff" strokeWidth={1} strokeDasharray="3 3" opacity={0.45} />
      ) : null}
    </Svg>
  );
}
