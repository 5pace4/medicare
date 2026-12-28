import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { Camera, GeoJSONSource, Layer, Map, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import type { LatLon } from '@/domain/workout';
import { useT } from '@/lib/i18n';
import { LIVE_ZOOM, MAX_FIT_ZOOM } from '@/lib/map-config';
import { useMapChoice } from '@/lib/map-style';

import { MIN_TOUCH, radius, spacing, useRaised, useTheme } from './theme';
import { Text } from './ui';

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

function bounds(route: readonly LatLon[]): [number, number, number, number] {
  let west = 180;
  let south = 90;
  let east = -180;
  let north = -90;
  for (const p of route) {
    west = Math.min(west, p.lon);
    east = Math.max(east, p.lon);
    south = Math.min(south, p.lat);
    north = Math.max(north, p.lat);
  }
  return [west, south, east, north];
}

/**
 * The route over a street map. The map comes from a downloaded country file when one covers the
 * place (no internet needed), otherwise from the online map. Drag to move, pinch or use the
 * buttons to zoom. `follow` keeps the latest point in the middle (live recording) until the person
 * moves the map; "re-centre" brings it back. Otherwise the whole route is fitted.
 */
export function LiveMap({
  route,
  height,
  follow = false,
  interactive = true,
  showEnds = true,
}: {
  route: readonly LatLon[];
  /** Fixed height in dp; leave out to fill the space the parent gives. */
  height?: number;
  follow?: boolean;
  /** false = a still picture: no touch, no buttons. */
  interactive?: boolean;
  showEnds?: boolean;
}) {
  const t = useT();
  const theme = useTheme();
  const camera = useRef<CameraRef>(null);
  // The latest zoom, so the buttons step from where the map is now.
  const zoom = useRef(follow ? LIVE_ZOOM : MAX_FIT_ZOOM);
  const [moved, setMoved] = useState(false);
  const last = route[route.length - 1] ?? null;
  const choice = useMapChoice(last ?? route[0] ?? null);
  const mapStyle = useMemo<string | StyleSpecification>(
    () =>
      choice.kind === 'none'
        ? {
            version: 8,
            sources: {},
            layers: [
              { id: 'plain', type: 'background', paint: { 'background-color': theme.surfaceAlt } },
            ],
          }
        : choice.style,
    [choice, theme.surfaceAlt],
  );

  // A line needs two points; with one (waiting for a first fix) there is nothing to draw yet.
  const line = useMemo(
    () =>
      route.length < 2
        ? { type: 'FeatureCollection' as const, features: [] }
        : {
            type: 'Feature' as const,
            properties: {},
            geometry: {
              type: 'LineString' as const,
              coordinates: route.map((p) => [p.lon, p.lat]),
            },
          },
    [route],
  );
  const dots = useMemo(() => {
    const first = route[0];
    const features = [];
    if (showEnds && first && !follow)
      features.push({
        type: 'Feature' as const,
        properties: { role: 'start' },
        geometry: { type: 'Point' as const, coordinates: [first.lon, first.lat] },
      });
    if (showEnds && last)
      features.push({
        type: 'Feature' as const,
        properties: { role: follow ? 'here' : 'end' },
        geometry: { type: 'Point' as const, coordinates: [last.lon, last.lat] },
      });
    return { type: 'FeatureCollection' as const, features };
  }, [route, last, follow, showEnds]);

  // Following: the camera is steered by the latest point. Fitting: it frames the whole route.
  const [initial] = useState(() => {
    if (follow && last)
      return { center: [last.lon, last.lat] as [number, number], zoom: LIVE_ZOOM };
    if (route.length > 1)
      return {
        bounds: bounds(route),
        padding: { top: 32, right: 32, bottom: 32, left: 32 },
      };
    const p = route[0];
    return { center: [p?.lon ?? 0, p?.lat ?? 0] as [number, number], zoom: MAX_FIT_ZOOM };
  });
  const lat = last?.lat;
  const lon = last?.lon;
  useEffect(() => {
    if (follow && !moved && lat !== undefined && lon !== undefined)
      camera.current?.easeTo({ center: [lon, lat], duration: 400 });
  }, [follow, moved, lat, lon]);

  const zoomBy = (delta: number) => {
    setMoved(true);
    camera.current?.zoomTo(Math.max(3, Math.min(19, zoom.current + delta)), { duration: 200 });
  };
  const reset = () => {
    setMoved(false);
    if (follow && last) camera.current?.easeTo({ center: [last.lon, last.lat], zoom: LIVE_ZOOM });
    else if (route.length > 1)
      camera.current?.fitBounds(bounds(route), {
        padding: { top: 32, right: 32, bottom: 32, left: 32 },
      });
  };

  return (
    <View
      style={{
        ...(height === undefined ? { flex: 1 } : { height }),
        borderRadius: radius.lg,
        backgroundColor: theme.surfaceAlt,
        borderWidth: 1,
        borderColor: theme.border,
        overflow: 'hidden',
      }}
    >
      <Map
        mapStyle={mapStyle}
        style={{ flex: 1 }}
        dragPan={interactive}
        touchZoom={interactive}
        doubleTapZoom={interactive}
        touchRotate={false}
        touchPitch={false}
        compass={false}
        logo={false}
        attributionPosition={{ bottom: 4, left: 4 }}
        onRegionDidChange={(e) => {
          zoom.current = e.nativeEvent.zoom;
          if (e.nativeEvent.userInteraction) setMoved(true);
        }}
      >
        <Camera ref={camera} initialViewState={initial} />
        <GeoJSONSource id="route" data={line}>
          <Layer
            id="route-casing"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': theme.surface, 'line-width': 9 }}
          />
          <Layer
            id="route-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': theme.primary, 'line-width': 5 }}
          />
        </GeoJSONSource>
        <GeoJSONSource id="route-dots" data={dots}>
          <Layer
            id="route-dots-layer"
            type="circle"
            paint={{
              'circle-radius': 8,
              'circle-stroke-width': 3,
              'circle-stroke-color': theme.surface,
              'circle-color': [
                'match',
                ['get', 'role'],
                'start',
                theme.success,
                'end',
                theme.danger,
                theme.primary,
              ],
            }}
          />
        </GeoJSONSource>
      </Map>
      {interactive ? (
        <>
          <View
            style={{ position: 'absolute', right: spacing.sm, top: spacing.sm, gap: spacing.sm }}
          >
            <MapButton label={t('workouts.map.zoomIn')} glyph="+" onPress={() => zoomBy(1)} />
            <MapButton label={t('workouts.map.zoomOut')} glyph="−" onPress={() => zoomBy(-1)} />
          </View>
          {moved ? (
            <View style={{ position: 'absolute', left: spacing.sm, top: spacing.sm }}>
              <MapButton
                label={t(follow ? 'workouts.map.recenter' : 'workouts.map.fit')}
                glyph="◎"
                onPress={reset}
              />
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
