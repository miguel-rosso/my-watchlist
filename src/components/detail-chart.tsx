import { useEffect, useMemo } from 'react';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';

import { useThemeColors } from '@/theme/use-theme-colors';
import { buildChart } from '@/utils/chart';

// Detail line/area chart (320×186 viewBox). The line draws on via an animated
// stroke-dash (the prototype's `drawline`), the area fades in, and an optional
// scrub index draws a crosshair + dot. Re-keying `animateKey` replays the draw.
const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
// Per the prototype: line draws with cubic-bezier(.5,0,.15,1); area fades with CSS 'ease'.
const DRAW_EASE = Easing.bezier(0.5, 0, 0.15, 1);
const AREA_EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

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
  const colors = useThemeColors();
  const c = useMemo(() => buildChart(series, up), [series, up]);
  const length = useMemo(() => polylineLength(c.pts) || 1, [c.pts]);

  const draw = useSharedValue(0);
  const areaIn = useSharedValue(0);
  useEffect(() => {
    draw.set(0);
    areaIn.set(0);
    draw.set(withTiming(1, { duration: 1150, easing: DRAW_EASE }));
    areaIn.set(withDelay(250, withTiming(1, { duration: 900, easing: AREA_EASE })));
  }, [animateKey, draw, areaIn]);

  // Idle last-point halos breathe (the prototype's @keyframes pulse: opacity .20↔.05, 2.2s).
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) }), -1, true));
  }, [pulse]);

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - draw.get()) }));
  const areaProps = useAnimatedProps(() => ({ fillOpacity: areaIn.get() }));
  const pulseProps = useAnimatedProps(() => ({ opacity: 0.05 + pulse.get() * 0.15 }));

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
      {/* No `vectorEffect="non-scaling-stroke"` here: with it, the dash geometry is
          computed in SCREEN px while `length` (and strokeDasharray) is in viewBox units
          (~320 wide). The SVG renders wider than 320, so the dash fell short of the path's
          real length and the line stopped before the end dot. In viewBox space the dash
          and the path share one coordinate system, so the draw reaches the last point. */}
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
          <Line x1={sx} y1={0} x2={sx} y2={148} stroke={colors.onSurfaceFaint} strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          <Circle cx={sx} cy={sy} r={6} fill={c.color} opacity={0.2} />
          <Circle cx={sx} cy={sy} r={3.6} fill={c.color} stroke={colors.background} strokeWidth={1.5} />
        </>
      ) : (
        <>
          <AnimatedCircle cx={c.lastX} cy={c.lastY} r={12} fill={c.color} animatedProps={pulseProps} />
          <AnimatedCircle cx={c.lastX} cy={c.lastY} r={7} fill={c.color} animatedProps={pulseProps} />
          <Circle cx={c.lastX} cy={c.lastY} r={3.4} fill={c.color} />
          <Circle cx={c.lastX} cy={c.lastY} r={1.4} fill="#fff" opacity={0.9} />
        </>
      )}
    </Svg>
  );
}
