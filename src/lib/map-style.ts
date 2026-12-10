import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { useMemo } from 'react';

import { packForPosition } from '@/domain/offline-maps';
import type { LatLon } from '@/domain/workout';

import offlineStyle from './map-style-offline.json';
import { useInstalledMaps } from './offline-maps';
import { usePreferences } from './preferences';

/**
 * Online street style (OpenFreeMap "Liberty", OpenStreetMap data, no key). The map is optional and
 * only the tiles are requested; the route and results never leave the phone.
 */
export const ONLINE_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

/** Same look as the online style, but fonts and icons come from the app and tiles from a file. */
function styleForFile(path: string, maxzoom: number): StyleSpecification {
  const style = JSON.parse(JSON.stringify(offlineStyle)) as StyleSpecification;
  style.sources['openmaptiles'] = {
    type: 'vector',
    url: `pmtiles://file://${path}`,
    maxzoom,
  };
  return style;
}

export type MapChoice =
  | { kind: 'offline'; style: StyleSpecification; mapId: string }
  | { kind: 'online'; style: string }
  | { kind: 'none' };

/**
 * Which map to draw around a place: a downloaded country that covers it (works with no internet),
 * otherwise the online map when the person allows it, otherwise no map (the route is still drawn).
 */
export function useMapChoice(anchor: LatLon | null): MapChoice {
  const maps = useInstalledMaps();
  const { mapOnline } = usePreferences();
  const pack = anchor
    ? packForPosition(
        maps.map((m) => ({ ...m, bounds: m.entry.bounds })),
        anchor,
      )
    : null;
  const path = pack?.path;
  const id = pack?.id;
  const maxzoom = pack?.entry.maxzoom ?? 13;
  // A new style object makes the map reload, so it is only rebuilt when the file changes.
  return useMemo<MapChoice>(
    () =>
      path && id
        ? { kind: 'offline', style: styleForFile(path, maxzoom), mapId: id }
        : mapOnline
          ? { kind: 'online', style: ONLINE_STYLE }
          : { kind: 'none' },
    [path, id, maxzoom, mapOnline],
  );
}
