# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-12-10 (branch `feat/workouts`) |
| Size | 27.49 MB (28,828,476 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | internet (only for the optional workout map and country map downloads, off by default); location (while the app is in use), physical activity (for the step count), foreground service, notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `2158c96bf866c2eeda9da0608dcec6138620f725482cb146c060efe920e09633` |

This build adds **offline country maps** to Workouts: in Profile > Workouts you can download a country once and the map, live tracing and the share picture then work with no internet (the map is a Google-like street map drawn from OpenStreetMap data). Profile > Workouts > Offline maps lists Bangladesh (77 MB; flag, size, Download with progress, pause and resume; a downloaded country shows a green "Downloaded" flag). It also adds **step counting** (always on; Android asks for "Physical activity" once when you open the workout screen) and makes the file smaller (native libraries are stored compressed). Tested on the emulator only: offline map with the network off, share picture and settings. Not yet tested on a real phone (outdoor tracing, step counting, the ARM libraries themselves).

Only the latest build is kept here. An older APK is kept only when the app version changes.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
