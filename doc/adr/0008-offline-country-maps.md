# ADR-0008: Downloadable country maps and a vector map engine

Status: accepted · Date: 2026-12-10

## Context

ADR-0007 gave workouts an optional online map drawn from raster tiles, and later a small tile cache. People still lose the map when they are offline in a place they have not seen, and the OpenStreetMap tile server forbids bulk downloading. The owner asked for a Google-Maps-style offline map: download once from Settings, keep it on the phone, and have live route tracing work with no internet. A whole-planet street map is about 84 GB, so it is offered one country at a time.

## Decision

- **Engine:** `@maplibre/maplibre-react-native` (MIT, MapLibre Native). About +8 MB in the APK (accepted by the owner). It draws vector tiles with a Google-like style, and reads PMTiles files from the phone's storage.
- **Country files:** built on the dev machine with Planetiler (OpenMapTiles schema, OpenStreetMap data), converted to PMTiles and cut to zoom 13 (Bangladesh: 247 MB at zoom 14, 77 MB at zoom 13; closer views scale the zoom 13 tiles up, streets and buildings stay readable). Published as release files of the project's public repository; `index.json` next to them lists what exists (id, name, size, https url, bounds, max zoom, ISO country code for the flag, continent for grouping), so a country can be added without an app update. The app validates this list (Zod) and only accepts https urls and safe ids.
- **In the app:** the Offline maps screen (opened from Profile > Workouts) lists maps on the phone first with a "Downloaded" flag, then the available ones grouped by continent with flags and a search box for a long list. Settings > Workouts has "Show a map on finished workouts", "Live map while recording", "Use the detailed internet map when connected" (on with the map switch) and an Offline maps list with Download, Cancel and Delete. Files are kept in `documents/maps`; deleting the app deletes them.
- **Which map draws:** the online map (OpenFreeMap "Liberty", no key) when allowed and the map service answers a tiny request (it has more detail than a country file, which stops at zoom 13); else a downloaded country that covers the place; else a plain background with the route. The downloaded map draws first and the online one takes over when the check succeeds. Fonts and icons for the offline style are bundled in the APK (`assets/map`, copied into the Android assets by `plugins/map-assets.js`), so nothing is fetched while drawing a downloaded map. Place names use the English or Latin name (the engine cannot shape Bengali joined letters).
- **Share image:** the map is rendered once as a still picture (`StaticMapImageManager`) with the route drawn into the style; if it cannot be made (no downloaded map and no connection) the plain route card is used. Hide-location still shares no map.
- **Replaced:** the raster `TileMap`, the tile cache and the Web Mercator tile maths are removed.
- **Downloads:** run in Android's DownloadManager (module `modules/map-download`), so they go on when the app is left or closed and retry after a lost connection; the file goes to the app's external folder, then is moved into `documents/maps`.
- **Privacy:** downloading a country asks only for a file (the server sees an IP address and the file name). The route and results are never sent. A downloaded map makes no requests at all.

## Consequences

- The engine adds two native libraries (arm64 10.8 MB, armeabi-v7a 7.9 MB uncompressed) and about 1.3 MB of fonts and icons: +23 MB with uncompressed libraries. Storing the libraries compressed in the APK (`expo.useLegacyPackaging=true`) brought the release APK to 27.5 MB, against 38.6 MB before. The 10 MB goal was already exceeded; installed size is larger than the file.
- The user must download a country before offline maps work; the first download needs internet and 77 MB or more of space.
- Map detail is limited by OpenStreetMap data (good in cities, thin for small shops); there is no search, traffic or turn-by-turn.
- Publishing a country needs a GitHub release on the project repository; the app has no other map source for downloads.
- Licence of the style and sprite files is still to be confirmed before a public release (`doc/dependencies.md`).
