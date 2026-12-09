/**
 * The one place that names the map service. The map is optional (Settings > Workout map, off by
 * default) and is the only thing in the app that uses the internet. Only tile pictures are asked
 * for, by tile number; the route and results are never sent. To change service, change this file.
 *
 * The standard OpenStreetMap server is meant for light use and asks apps to identify themselves
 * (see ADR-0007). If it ever blocks the app, point TILE_URL at another raster tile service.
 */
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_USER_AGENT = 'Medicare-Android/0.1 (personal health app)';
export const MAP_ATTRIBUTION = '© OpenStreetMap';
/** Zoom for the live map while recording (about 150 m across a phone screen; shops, schools and hospitals show here). */
export const LIVE_ZOOM = 17;
/** Closest zoom when fitting a finished route (a very short route still shows its streets). */
export const MAX_FIT_ZOOM = 17;
