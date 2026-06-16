import Svg, { Circle, Polyline } from 'react-native-svg';

import { sparkPoints } from '@/utils/chart';

// Row sparkline — 46×20. SVG ports 1:1 with react-native-svg; the point math is the
// prototype's (sparkPoints). The end dot has a faint halo (the "live" marker).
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
      <Circle cx={width} cy={endY} r={3.4} fill={color} opacity={0.16} />
      <Circle cx={width} cy={endY} r={1.7} fill={color} />
    </Svg>
  );
}
