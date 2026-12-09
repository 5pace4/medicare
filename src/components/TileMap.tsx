import { useEffect, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import {
  fitView,
  panView,
  tileUrl,
  toScreen,
  viewAround,
  visibleTiles,
  zoomView,
  type MapView,
} from '@/domain/map-tiles';
import type { LatLon } from '@/domain/workout';
import { useT } from '@/lib/i18n';
import {
  LIVE_ZOOM,
  MAP_ATTRIBUTION,
  MAX_FIT_ZOOM,
  TILE_URL,
  TILE_USER_AGENT,
} from '@/lib/map-config';

import { thin } from './RouteMap';
import { MIN_TOUCH, radius, spacing, useRaised, useTheme, withAlpha } from './theme';
import { Text } from './ui';

const HEADERS = { 'User-Agent': TILE_USER_AGENT };

function touchDistance(e: GestureResponderEvent): number {
  const [a, b] = e.nativeEvent.touches;
  return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
}

function MapButton({
  label,
  glyph,
  onPress,
}: {
  label: string;
  glyph: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const raised = useRaised();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: theme.ripple }}
      style={[
        {
          width: MIN_TOUCH,
          height: MIN_TOUCH,
          borderRadius: radius.md,
          backgroundColor: theme.surface,
          borderWidth: 1,
          borderColor: theme.border,
          alignItems: 'center',
          justifyContent: 'center',
        },
        raised,
      ]}
    >
      <Text style={{ fontSize: 24, fontWeight: '700', color: theme.primary }}>{glyph}</Text>
    </Pressable>
  );
}

/**
 * The route over a street map loaded over the internet (OpenStreetMap tiles, which show streets,
 * hospitals, schools, mosques, shops and so on as you zoom in). Drag to move, pinch or use the
 * buttons to zoom. `follow` keeps the latest point in the middle (live recording) until the person
 * moves the map; "re-centre" brings it back. Otherwise the whole route is fitted. Without a
 * connection the tiles do not appear and the route is still drawn on the plain background.
 */
export function TileMap({
  route,
  height,
  follow = false,
  interactive = true,
  showEnds = true,
  onSettled,
}: {
  route: readonly LatLon[];
  height: number;
  follow?: boolean;
  /** false = a still picture: no touch, no buttons (used for the share card). */
  interactive?: boolean;
  showEnds?: boolean;
  /** Called once every visible tile has loaded or failed, so a picture can be taken. */
  onSettled?: () => void;
}) {
  const t = useT();
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [manual, setManual] = useState<MapView | null>(null);
  const [followZoom, setFollowZoom] = useState(LIVE_ZOOM);
  const [settledTiles, setSettledTiles] = useState<ReadonlySet<string>>(new Set());
  const last = route[route.length - 1];

  let auto: MapView | null = null;
  if (width > 0 && route.length > 0) {
    auto =
      follow && last
        ? viewAround(last, followZoom, width, height)
        : fitView(route, width, height, 32, MAX_FIT_ZOOM);
  }
  const view = manual ?? auto;

  // The gesture handlers are created once, so they read the latest state through a ref.
  const live = useRef({ view, width, height });
  useEffect(() => {
    live.current = { view, width, height };
  });
  const gesture = useRef({ x: 0, y: 0, pinch: 0 });

  // The handlers read `live` and `gesture` only when a finger moves, never during render, so the
  // "ref read during render" warning is a false positive here.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Keep the gesture when the map sits inside a scrolling screen.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        gesture.current = { x: 0, y: 0, pinch: touchDistance(e) };
      },
      onPanResponderMove: (e, g) => {
        const { view: current, width: w, height: h } = live.current;
        if (!current) return;
        if (e.nativeEvent.touches.length >= 2) {
          const distance = touchDistance(e);
          if (gesture.current.pinch === 0) {
            gesture.current.pinch = distance;
            return;
          }
          const ratio = distance / gesture.current.pinch;
          if (ratio >= 1.8 || ratio <= 1 / 1.8) {
            const [a, b] = e.nativeEvent.touches;
            if (!a || !b) return;
            const focus = {
              x: (a.locationX + b.locationX) / 2,
              y: (a.locationY + b.locationY) / 2,
            };
            setManual(zoomView(current, ratio > 1 ? 1 : -1, w, h, focus));
            gesture.current.pinch = distance;
          }
          return;
        }
        gesture.current.pinch = 0;
        const dx = g.dx - gesture.current.x;
        const dy = g.dy - gesture.current.y;
        gesture.current.x = g.dx;
        gesture.current.y = g.dy;
        setManual(panView(current, dx, dy));
      },
    }),
  );

  const zoom = (delta: number) => {
    if (manual) setManual(zoomView(manual, delta, width, height));
    else if (follow) setFollowZoom((z) => Math.max(3, Math.min(19, z + delta)));
    else if (auto) setManual(zoomView(auto, delta, width, height));
  };

  const tiles = view ? visibleTiles(view, width, height) : [];
  const allSettled =
    tiles.length > 0 && tiles.every((tile) => settledTiles.has(tileUrl(TILE_URL, tile)));
  useEffect(() => {
    if (allSettled) onSettled?.();
  }, [allSettled, onSettled]);
  const points = view ? thin(route).map((p) => toScreen(p, view)) : [];
  const first = points[0];
  const end = points[points.length - 1];
  const line = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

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
      {tiles.map((tile) => (
        <Image
          key={`${tile.z}/${tile.x}/${tile.y}/${tile.left}`}
          accessibilityIgnoresInvertColors
          onLoadEnd={() => setSettledTiles((prev) => new Set(prev).add(tileUrl(TILE_URL, tile)))}
          source={{ uri: tileUrl(TILE_URL, tile), headers: HEADERS }}
          style={{ position: 'absolute', left: tile.left, top: tile.top, width: 256, height: 256 }}
        />
      ))}
      {view && points.length > 0 ? (
        <Svg
          width={width}
          height={height}
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0 }}
        >
          {points.length > 1 ? (
            <>
              <Polyline
                points={line}
                fill="none"
                stroke={theme.surface}
                strokeWidth={9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Polyline
                points={line}
                fill="none"
                stroke={theme.primary}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : null}
          {showEnds && !follow && first ? (
            <Circle
              cx={first.x}
              cy={first.y}
              r={8}
              fill={theme.success}
              stroke={theme.surface}
              strokeWidth={3}
            />
          ) : null}
          {showEnds && end ? (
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
      {interactive ? (
        <>
          {/* Touch layer: drag and pinch. Sits under the buttons. */}
          <View
            accessible
            accessibilityLabel={t('workouts.map.label')}
            style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
            {...responder.panHandlers}
          />
          <View
            style={{ position: 'absolute', right: spacing.sm, top: spacing.sm, gap: spacing.sm }}
          >
            <MapButton label={t('workouts.map.zoomIn')} glyph="+" onPress={() => zoom(1)} />
            <MapButton label={t('workouts.map.zoomOut')} glyph="−" onPress={() => zoom(-1)} />
          </View>
          {manual || (follow && followZoom !== LIVE_ZOOM) ? (
            <View style={{ position: 'absolute', left: spacing.sm, top: spacing.sm }}>
              <MapButton
                label={t(follow ? 'workouts.map.recenter' : 'workouts.map.fit')}
                glyph="◎"
                onPress={() => {
                  setManual(null);
                  setFollowZoom(LIVE_ZOOM);
                }}
              />
            </View>
          ) : null}
        </>
      ) : null}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: spacing.xs,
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
