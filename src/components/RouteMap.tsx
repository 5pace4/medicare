import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';

import { projectRoute, type LatLon } from '@/domain/workout';

import { radius, useTheme } from './theme';

/** More points than this make no visible difference on a phone screen; thinning keeps drawing quick. */
const MAX_DRAWN_POINTS = 600;

export function thin<T>(points: readonly T[]): T[] {
  if (points.length <= MAX_DRAWN_POINTS) return [...points];
  const step = points.length / MAX_DRAWN_POINTS;
  const out: T[] = [];
  for (let i = 0; i < MAX_DRAWN_POINTS; i++) out.push(points[Math.floor(i * step)]!);
  out.push(points[points.length - 1]!);
  return out;
}

const GRID = 30;

/**
 * A made-up street grid for the share card: it looks like a map but is the same for every
 * workout and drawn from nothing but the box size, so it carries no place at all.
 */
function BlankMap({ width, height }: { width: number; height: number }) {
  const theme = useTheme();
  const cols = Math.ceil(width / GRID);
  const rows = Math.ceil(height / GRID);
  return (
    <>
      {Array.from({ length: cols }, (_, i) => (
        <Line
          key={`v${i}`}
          x1={i * GRID + 8}
          y1={0}
          x2={i * GRID + 8}
          y2={height}
          stroke={theme.bandAvatar}
          strokeWidth={1}
        />
      ))}
      {Array.from({ length: rows }, (_, i) => (
        <Line
          key={`h${i}`}
          x1={0}
          y1={i * GRID + 12}
          x2={width}
          y2={i * GRID + 12}
          stroke={theme.bandAvatar}
          strokeWidth={1}
        />
      ))}
      <Path
        d={`M0 ${height * 0.78} C ${width * 0.3} ${height * 0.5}, ${width * 0.55} ${height * 0.95}, ${width} ${height * 0.4}`}
        fill="none"
        stroke={theme.bandAvatar}
        strokeWidth={5}
        strokeLinecap="round"
      />
    </>
  );
}

/**
 * The route as a line with a start dot and an end dot, north up, fitted to the box. No map tiles:
 * it works anywhere with no data. The shape is true to the ground (east-west is scaled by latitude).
 */
export function RouteMap({
  route,
  height,
  showEnds = true,
  onBand = false,
  bare = false,
  lineWidth = 5,
}: {
  route: readonly LatLon[];
  height: number;
  /** Hide the start and end dots, e.g. in a picture meant for sharing from home. */
  showEnds?: boolean;
  /** Draw on the blue band (share card): white line on a frosted panel. */
  onBand?: boolean;
  /** Only the line, with a soft dark outline, to lie over a photo (no panel, no grid). */
  bare?: boolean;
  lineWidth?: number;
}) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const drawn = thin(route);
  const { points } = projectRoute(drawn, width, height, 24);
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        height,
        borderRadius: radius.lg,
        backgroundColor: bare ? 'transparent' : onBand ? theme.bandPanel : theme.surfaceAlt,
        borderWidth: onBand || bare ? 0 : 1,
        borderColor: theme.border,
        overflow: 'hidden',
      }}
    >
      {width > 0 && points.length > 0 ? (
        <Svg width={width} height={height}>
          {onBand && !bare ? <BlankMap width={width} height={height} /> : null}
          {bare && points.length > 1 ? (
            <Polyline
              points={points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
              fill="none"
              stroke={theme.bandShade}
              strokeOpacity={0.55}
              strokeWidth={lineWidth + 4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {points.length > 1 ? (
            <Polyline
              points={points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
              fill="none"
              stroke={onBand ? theme.onBand : theme.primary}
              strokeWidth={lineWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {showEnds && first ? (
            <Circle
              cx={first.x}
              cy={first.y}
              r={8}
              fill={onBand ? theme.bandAccent : theme.success}
              stroke={onBand ? theme.onBand : theme.surface}
              strokeWidth={3}
            />
          ) : null}
          {showEnds && last && points.length > 1 ? (
            <Circle
              cx={last.x}
              cy={last.y}
              r={8}
              fill={onBand ? theme.onBand : theme.danger}
              stroke={onBand ? theme.bandAccent : theme.surface}
              strokeWidth={3}
            />
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}
