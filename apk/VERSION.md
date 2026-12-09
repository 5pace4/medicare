# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-12-10 (branch `feat/workouts`) |
| Size | 38.62 MB (40,494,231 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | internet (only for the optional workout map, off by default); location (while the app is in use), foreground service, notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `b10b02d64350f756a9626a5c2485f6c673ca299a61092d38e7b0e7d1cc7ac834` |

This build adds **Workouts** (My plan, third switch): record a walk, run or ride with GPS (live map while recording if you turn it on), see the route on a map, distance, time, pace and splits, and share a designed picture of it. Finished workouts are deleted after one week unless you change it in Profile > Workouts. The header shows your first name. Not yet tested outdoors on a real phone.

The earlier APK in this folder was broken (it was missing the location module) and is replaced by this one.

Only the latest build is kept here. An older APK is kept only when the app version changes.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
