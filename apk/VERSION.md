# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-12-09 (branch `feat/workouts`) |
| Size | 38.44 MB (40,303,216 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | no internet; location (while the app is in use), foreground service, notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `bd5a7424ebf1a68efb726c3bfd2bb659e975bf4752648f78d7d5b75efb35021a` |

This build adds **Workouts** (My plan, third switch): record a walk, run or ride with GPS, see the route, distance, time, pace and splits, and export a GPX file. The route is drawn on a plain background (no map yet). Not yet tested outdoors on a real phone.

Only the latest build is kept here. An older APK is kept only when the app version changes.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
