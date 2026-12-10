import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { useMemo } from 'react';

import { chooseMapKind, packForPosition } from '@/domain/offline-maps';
import type { LatLon } from '@/domain/workout';

import { useCanReach } from './connectivity';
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
 * Which map to draw around a place. The online map has more detail than a downloaded one, so it is
 * used when the person allows it and the map service can be reached; otherwise a downloaded
 * country that covers the place (works with no signal); otherwise no map (the route still draws).
 */
export function useMapChoice(anchor: LatLon | null): MapChoice {
  const maps = useInstalledMaps();
  const { mapOnline } = usePreferences();
  const connected = useCanReach(ONLINE_STYLE, mapOnline);
  const pack = anchor
    ? packForPosition(
        maps.map((m) => ({ ...m, bounds: m.entry.bounds })),
        anchor,
      )
    : null;
  const path = pack?.path;
  const id = pack?.id;
  const maxzoom = pack?.entry.maxzoom ?? 13;
  const kind = chooseMapKind({ allowOnline: mapOnline, connected, hasDownloaded: !!path });
  // A new style object makes the map reload, so it is only rebuilt when the choice changes.
  return useMemo<MapChoice>(() => {
    if (kind === 'online') return { kind, style: ONLINE_STYLE };
    if (kind === 'offline' && path && id)
      return { kind, style: styleForFile(path, maxzoom), mapId: id };
    return { kind: 'none' };
  }, [kind, path, id, maxzoom]);
}
