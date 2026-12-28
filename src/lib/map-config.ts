/**
 * Map zoom levels. Which map is drawn (a downloaded country, the online map, or none) is decided
 * in `map-style.ts`; the online map is optional (Settings > Workouts) and the only thing in the
 * app that uses the internet besides downloading a country map the person asked for.
 */
/** Zoom for the live map while recording (about 150 m across a phone screen; shops, schools and hospitals show here). */
export const LIVE_ZOOM = 17;
/** Closest zoom when fitting a finished route (a very short route still shows its streets). */
export const MAX_FIT_ZOOM = 17;
