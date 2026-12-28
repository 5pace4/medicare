import { StaticMapImageManager } from '@maplibre/maplibre-react-native';
import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import type { LatLon } from '@/domain/workout';
import { ONLINE_STYLE, useMapChoice } from '@/lib/map-style';

import { useTheme } from './theme';

/** The style with the route, its start and end drawn into it, so a still picture shows them too. */
function withRoute(
  base: StyleSpecification,
  route: readonly LatLon[],
  colors: { line: string; casing: string; start: string; end: string },
): StyleSpecification {
  const first = route[0];
  const last = route[route.length - 1];
  return {
    ...base,
    sources: {
      ...base.sources,
      'medicare-route': {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: route.map((p) => [p.lon, p.lat]) },
            },
          ],
        },
      },
      'medicare-ends': {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [first, last].flatMap((p, i) =>
            p
              ? [
                  {
                    type: 'Feature' as const,
                    properties: { role: i === 0 ? 'start' : 'end' },
                    geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
                  },
                ]
              : [],
          ),
        },
      },
    },
    layers: [
      ...base.layers,
      {
        id: 'medicare-casing',
        type: 'line',
        source: 'medicare-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': colors.casing, 'line-width': 9 },
      },
      {
        id: 'medicare-line',
        type: 'line',
        source: 'medicare-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': colors.line, 'line-width': 5 },
      },
      {
        id: 'medicare-ends',
        type: 'circle',
        source: 'medicare-ends',
        paint: {
          'circle-radius': 8,
          'circle-stroke-width': 3,
          'circle-stroke-color': colors.casing,
          'circle-color': ['match', ['get', 'role'], 'start', colors.start, colors.end],
        },
      },
    ],
  };
}

function boundsOf(route: readonly LatLon[]): [number, number, number, number] {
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
  // Room around the route, and a minimum size so a very short walk still shows its streets.
  const padLon = Math.max((east - west) * 0.2, 0.0006);
  const padLat = Math.max((north - south) * 0.2, 0.0006);
  return [west - padLon, south - padLat, east + padLon, north + padLat];
}

/**
 * The route over the map as one still picture (for the share image, which cannot hold a live map).
 * It uses a downloaded country map when one covers the route, otherwise the online map. If neither
 * works it draws nothing and calls `onFailed`, so the caller can show the plain route instead.
 */
export function MapSnapshot({
  route,
  width,
  height,
  onSettled,
  onFailed,
}: {
  route: readonly LatLon[];
  width: number;
  height: number;
  onSettled: () => void;
  onFailed: () => void;
}) {
  const theme = useTheme();
  const choice = useMapChoice(route[0] ?? null);
  const [uri, setUri] = useState<string | null>(null);
  const kind = choice.kind;
  const style = choice.kind === 'offline' ? choice.style : null;

  useEffect(() => {
    let alive = true;
    const colors = {
      line: theme.primary,
      casing: theme.surface,
      start: theme.success,
      end: theme.danger,
    };
    void (async () => {
      try {
        if (kind === 'none' || route.length < 2) throw new Error('no map');
        let base = style;
        if (!base) {
          const response = await fetch(ONLINE_STYLE);
          if (!response.ok) throw new Error('style');
          base = (await response.json()) as StyleSpecification;
        }
        const file = await StaticMapImageManager.createImage({
          mapStyle: withRoute(base, route, colors),
          bounds: boundsOf(route),
          width: Math.round(width * 2),
          height: Math.round(height * 2),
          output: 'file',
          logo: false,
        });
        if (alive) setUri(file);
      } catch {
        if (alive) onFailed();
      }
    })();
    return () => {
      alive = false;
    };
    // The picture is made once per route and map; colors and callbacks do not need to remake it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, style, route, width, height]);

  if (!uri) return <View style={{ width, height, backgroundColor: theme.surfaceAlt }} />;
  return (
    <Image
      accessibilityIgnoresInvertColors
      onLoadEnd={onSettled}
      source={{ uri }}
      style={{ width, height }}
    />
  );
}
