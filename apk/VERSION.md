# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-12-30 (branch `feat/share-photo`) |
| Size | 27.52 MB (28,854,744 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | internet (only for the optional workout map and country map downloads, off by default); location (while the app is in use), physical activity (for the step count), foreground service, notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `34e17e2fcbdb92abf89f4d7cb80c6c9eba6e01307b9921569e73fedca1af4f30` |

This build lets you **use a photo from your gallery as the background of the workout share picture** (route and figures drawn over it). It also adds **medicine name suggestions** (type 2+ letters in a new medicine, tap a brand or generic name to fill name and form; offline list). It also shows **steps on the share picture** (moving time when no steps were counted), and fixes the **step count showing 0** (the step sensor is now kept registered during a workout; confirmed on a real phone), makes **map downloads continue in the background** (Android's download service: leave the app or close it and the download goes on, with a progress notification; Pause is replaced by Cancel and Try again), uses the detailed **internet map automatically when connected** and the downloaded one with no signal, and adds **pull to refresh** on Today, My plan, Visits, History and Workouts. Earlier in this branch it added **offline country maps** to Workouts: in Profile > Workouts you can download a country once and the map, live tracing and the share picture then work with no internet (the map is a Google-like street map drawn from OpenStreetMap data). Profile > Workouts > Offline maps lists Bangladesh (77 MB; flag, size, Download with progress, pause and resume; a downloaded country shows a green "Downloaded" flag). It also adds **step counting** (always on; Android asks for "Physical activity" once when you open the workout screen) and makes the file smaller (native libraries are stored compressed). Tested on the emulator only: download left in the background and after force-stop, pull to refresh, offline map with the network off, share picture and settings. Not yet tested on a real phone (outdoor tracing, step counting, the ARM libraries themselves).

Only the latest build is kept here. An older APK is kept only when the app version changes.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
