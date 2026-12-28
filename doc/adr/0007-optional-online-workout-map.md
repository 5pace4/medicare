# ADR-0007: Optional online map for workouts (first use of the internet)

Status: accepted, map drawing superseded by ADR-0008 (the raster `TileMap` and tile cache described below were replaced by the MapLibre vector map and downloadable country maps) · Date: 2026-12-09

## Context

Workouts record a GPS route. A route on a plain background is accurate but hard to read; people expect streets under it. A bundled offline map was considered and rejected by the owner: a worldwide map is far too large to ship, a Bangladesh-only map does not suit use anywhere in the world, and importing map files is more work than a personal app should ask. The only native map engine looked at (MapLibre Native) adds about 8 MB to the APK, which is already over the 10 MB goal.

This reverses the rule "no network calls, release ships without `INTERNET`" for this one feature (CLAUDE.md names it as needing an ADR first).

## Decision

- The map is **optional and off by default**: Settings > Workout map has "Show a map on finished workouts" and, under it, "Live map while recording". The settings screen says plainly that it uses the internet and what the map service can learn.
- **Only map tile pictures are requested**, by tile number (`z/x/y`) from OpenStreetMap's standard raster server. The route, results, name and any other data are never sent. The service can tell roughly where the person is (the area on screen) and their IP address, as with any web request.
- **No new dependency and no native engine.** `src/domain/map-tiles.ts` (pure, tested) does the Web Mercator maths and chooses the tiles; `TileMap` draws them with React Native `Image` and puts the route on top with `react-native-svg`. APK size does not change.
- **Recording never depends on the map.** Without a connection the tiles do not appear and the route is drawn on the plain background; GPS, distance and saving are unaffected.
- The tile server is named in one file, `src/lib/map-config.ts`, with the identifying `User-Agent` the OSM tile policy asks for and the "© OpenStreetMap" credit on the map. To change service, edit that file.
- **Permissions.** The release build now keeps `INTERNET` (the overlay in `plugins/release-permissions.js` still removes the push-registration, draw-over-apps and legacy storage permissions). `npm run check:manifest` reports it. No other code makes network calls; every new dependency is still checked for that.
- The privacy statement changes from "no network at all" to "no data leaves the phone except map pictures requested when the map is turned on".

## Consequences

- The standard OSM tile server is meant for light use. It suits a personal or small-group app; if the app were distributed widely it would need its own tile source or a provider that allows it. Using the tile server as a one-line setting keeps that a small change.
- Play Data Safety (if ever published): still "no data collected", but the store text should mention the optional map request.
- **Addendum 2026-12-10: tile cache.** Tiles the person has seen are kept in `documents/map-tiles` (`src/lib/tile-cache.ts`, cap 60 MB, oldest removed first), so the map still shows in places visited before with no connection. While following a position, a ring of tiles around the screen and two zoom levels out are fetched quietly (a few dozen tiles), so a finished route can be fitted offline. No bulk download; a whole-country offline map is still not offered (it needs a vector engine, about +8 MB, and a map file source; separate ADR).
- Not done, possible later: an offline map pack for people who want one.
