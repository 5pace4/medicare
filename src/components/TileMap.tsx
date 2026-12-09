import { useState } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import {
  fitView,
  toScreen,
  viewAround,
  visibleTiles,
  tileUrl,
  type MapView,
} from '@/domain/map-tiles';
import type { LatLon } from '@/domain/workout';
import {
  LIVE_ZOOM,
  MAP_ATTRIBUTION,
  MAX_FIT_ZOOM,
  TILE_URL,
  TILE_USER_AGENT,
} from '@/lib/map-config';

import { thin } from './RouteMap';
import { Text } from './ui';
import { radius, spacing, useTheme, withAlpha } from './theme';

const HEADERS = { 'User-Agent': TILE_USER_AGENT };

/**
 * The route over a street map loaded over the internet (OpenStreetMap tiles). `follow` keeps the
 * latest point in the middle (live recording); otherwise the whole route is fitted. Without a
 * connection the tiles simply do not appear and the route is still drawn on the plain background.
 */
export function TileMap({
  route,
  height,
  follow = false,
}: {
  route: readonly LatLon[];
  height: number;
  follow?: boolean;
}) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const last = route[route.length - 1];

  let view: MapView | null = null;
  if (width > 0 && route.length > 0) {
    view =
      follow && last
        ? viewAround(last, LIVE_ZOOM, width, height)
        : fitView(route, width, height, 32, MAX_FIT_ZOOM);
  }
  const tiles = view ? visibleTiles(view, width, height) : [];
  const points = view ? thin(route).map((p) => toScreen(p, view)) : [];
  const first = points[0];
  const end = points[points.length - 1];

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        height,
        borderRadius: radius.lg,
        backgroundColor: theme.surfaceAlt,
        borderWidth: 1,
        borderColor: theme.border,
        overflow: 'hidden',
      }}
    >
      {tiles.map((t) => (
        <Image
          key={`${t.z}/${t.x}/${t.y}/${t.left}`}
          accessibilityIgnoresInvertColors
          source={{ uri: tileUrl(TILE_URL, t), headers: HEADERS }}
          style={{ position: 'absolute', left: t.left, top: t.top, width: 256, height: 256 }}
        />
      ))}
      {view && points.length > 0 ? (
        <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
          {points.length > 1 ? (
            <Polyline
              points={points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
              fill="none"
              stroke={theme.surface}
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {points.length > 1 ? (
            <Polyline
              points={points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
              fill="none"
              stroke={theme.primary}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {!follow && first ? (
            <Circle
              cx={first.x}
              cy={first.y}
              r={8}
              fill={theme.success}
              stroke={theme.surface}
              strokeWidth={3}
            />
          ) : null}
          {end ? (
            <Circle
              cx={end.x}
              cy={end.y}
              r={follow ? 9 : 8}
              fill={follow ? theme.primary : theme.danger}
              stroke={theme.surface}
              strokeWidth={3}
            />
          ) : null}
        </Svg>
      ) : null}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: spacing.xs,
          bottom: spacing.xs,
          backgroundColor: withAlpha(theme.surface, 0.85),
          borderRadius: radius.sm,
          paddingHorizontal: 6,
          paddingVertical: 2,
        }}
      >
        <Text variant="caption" style={{ fontSize: 11 }}>
          {MAP_ATTRIBUTION}
        </Text>
      </View>
    </View>
  );
}
