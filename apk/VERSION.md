# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-11-29 |
| Size | about 38 MB (39,684,920 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | no internet; notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `253a8e6d61edcd56f95378dfd6d321e3a9a93c33ffada57c2ece72b569937e74` |

Only the latest build is kept here. An older APK is kept only when the app version changes.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
