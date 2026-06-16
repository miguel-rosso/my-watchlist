import { useEffect, useMemo } from 'react';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';

import { EASE_BEZIER } from '@/theme/tokens';
import { buildChart } from '@/utils/chart';

// Detail line/area chart (320×186 viewBox). The line draws on via an animated
// stroke-dash (the prototype's `drawline`), the area fades in, and an optional
// scrub index draws a crosshair + dot. Re-keying `animateKey` replays the draw.
const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const EASE = Easing.bezier(...EASE_BEZIER);

function polylineLength(pts: string) {
  const coords = pts.split(' ').map((p) => p.split(',').map(Number));
  let len = 0;
  for (let i = 1; i < coords.length; i++) {
    len += Math.hypot(coords[i][0] - coords[i - 1][0], coords[i][1] - coords[i - 1][1]);
  }
  return len;
}

export function DetailChart({
  series,
  up,
  height = 186,
  scrubIdx = null,
  animateKey,
}: {
  series: number[];
  up: boolean;
  height?: number;
  scrubIdx?: number | null;
  animateKey?: string | number;
}) {
  const c = useMemo(() => buildChart(series, up), [series, up]);
  const length = useMemo(() => polylineLength(c.pts) || 1, [c.pts]);

  const draw = useSharedValue(0);
  const areaIn = useSharedValue(0);
  useEffect(() => {
    draw.set(0);
    areaIn.set(0);
    draw.set(withTiming(1, { duration: 1150, easing: EASE }));
    areaIn.set(withTiming(1, { duration: 900, easing: EASE }));
  }, [animateKey, draw, areaIn]);

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - draw.get()) }));
  const areaProps = useAnimatedProps(() => ({ fillOpacity: areaIn.get() }));

  const showScrub = scrubIdx != null && scrubIdx >= 0 && scrubIdx < series.length;
  const sx = showScrub ? c.X(scrubIdx as number) : 0;
  const sy = showScrub ? c.Y(series[scrubIdx as number]) : 0;

  return (
    <Svg viewBox="0 0 320 186" width="100%" height={height} style={{ overflow: 'visible' }}>
      <Defs>
        <LinearGradient id="detailArea" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={c.color} stopOpacity={0.32} />
          <Stop offset="100%" stopColor={c.color} stopOpacity={0} />
        </LinearGradient>
      </Defs>

      <AnimatedPath d={c.area} fill="url(#detailArea)" animatedProps={areaProps} />
      <AnimatedPolyline
        points={c.pts}
        fill="none"
        stroke={c.color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={length}
        animatedProps={lineProps}
      />

      {showScrub ? (
        <>
          <Line x1={sx} y1={2} x2={sx} y2={148} stroke={c.color} strokeWidth={1} strokeDasharray="3 3" opacity={0.5} />
          <Circle cx={sx} cy={sy} r={8} fill={c.color} opacity={0.18} />
          <Circle cx={sx} cy={sy} r={4.5} fill={c.color} />
        </>
      ) : (
        <Circle cx={c.lastX} cy={c.lastY} r={3.4} fill={c.color} />
      )}
    </Svg>
  );
}
