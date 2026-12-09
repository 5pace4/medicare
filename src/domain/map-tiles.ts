/**
 * Slippy-map maths (Web Mercator, 256 px tiles): where a latitude/longitude falls on screen and
 * which tiles are needed to cover a box. Pure, so the route and the tile pictures line up exactly
 * and this is tested without a phone. Used only when the person turns the map on.
 */

import type { LatLon } from './workout';

export const TILE_SIZE = 256;
/** Web Mercator cannot show the poles. */
const MAX_LAT = 85.0511287798;

export interface Px {
  x: number;
  y: number;
}

/** What is on screen: a zoom level and the world-pixel position of the box's top-left corner. */
export interface MapView {
  zoom: number;
  originX: number;
  originY: number;
}

export interface Tile {
  z: number;
  /** Column, wrapped around the world (a view across the date line still gets valid tiles). */
  x: number;
  y: number;
  /** Screen position of the tile's top-left corner. */
  left: number;
  top: number;
}

/** Position on the whole world map at this zoom, in pixels from its top-left corner. */
export function worldPx(p: LatLon, zoom: number): Px {
  const size = TILE_SIZE * 2 ** zoom;
  const lat = Math.max(-MAX_LAT, Math.min(MAX_LAT, p.lat));
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((p.lon + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export function toScreen(p: LatLon, view: MapView): Px {
  const w = worldPx(p, view.zoom);
  return { x: w.x - view.originX, y: w.y - view.originY };
}

/** A view of the given size centred on a point. */
export function viewAround(center: LatLon, zoom: number, width: number, height: number): MapView {
  const c = worldPx(center, zoom);
  return { zoom, originX: c.x - width / 2, originY: c.y - height / 2 };
}

/**
 * The closest zoom (up to `maxZoom`) at which the whole route fits inside the box with `padding`
 * on every side, centred. A single point, or a route that never moves, gets `maxZoom`.
 */
export function fitView(
  route: readonly LatLon[],
  width: number,
  height: number,
  padding: number,
  maxZoom = 17,
): MapView {
  const availW = Math.max(1, width - 2 * padding);
  const availH = Math.max(1, height - 2 * padding);
  for (let zoom = maxZoom; zoom >= 0; zoom--) {
    const px = route.map((p) => worldPx(p, zoom));
    const xs = px.map((p) => p.x);
    const ys = px.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    if (zoom === 0 || (maxX - minX <= availW && maxY - minY <= availH)) {
      return {
        zoom,
        originX: (minX + maxX) / 2 - width / 2,
        originY: (minY + maxY) / 2 - height / 2,
      };
    }
  }
  return { zoom: 0, originX: 0, originY: 0 };
}

/** The tiles that cover the box, with where to draw each. Rows above or below the world are left out. */
export function visibleTiles(view: MapView, width: number, height: number): Tile[] {
  const n = 2 ** view.zoom;
  const firstCol = Math.floor(view.originX / TILE_SIZE);
  const lastCol = Math.floor((view.originX + width) / TILE_SIZE);
  const firstRow = Math.floor(view.originY / TILE_SIZE);
  const lastRow = Math.floor((view.originY + height) / TILE_SIZE);
  const tiles: Tile[] = [];
  for (let row = firstRow; row <= lastRow; row++) {
    if (row < 0 || row >= n) continue;
    for (let col = firstCol; col <= lastCol; col++) {
      tiles.push({
        z: view.zoom,
        x: ((col % n) + n) % n,
        y: row,
        left: col * TILE_SIZE - view.originX,
        top: row * TILE_SIZE - view.originY,
      });
    }
  }
  return tiles;
}

export function tileUrl(template: string, t: { z: number; x: number; y: number }): string {
  return template
    .replace('{z}', String(t.z))
    .replace('{x}', String(t.x))
    .replace('{y}', String(t.y));
}
