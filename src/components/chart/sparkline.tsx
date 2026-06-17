import Svg, { Circle, Polyline } from 'react-native-svg';

import { sparkPoints } from '@/utils/chart';

// Row sparkline — 46×20. Point math is the prototype's (sparkPoints).
export function Sparkline({
  data,
  color,
  width = 46,
  height = 20,
}: {
  data: number[];
  color: string;
  width?: number;
  height?: number;
}) {
  const { pts, endY } = sparkPoints(data, width, height);
  // Re-renders every tick, once per visible row — keep it lean: line + single end dot, no halo Circle
  // (dropped to cut per-tick SVG reconciliation).
  return (
    <Svg width={width} height={height} style={{ overflow: 'visible' }}>
      <Polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={width} cy={endY} r={1.7} fill={color} />
    </Svg>
  );
}
