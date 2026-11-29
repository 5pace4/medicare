# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-11-29 |
| Size | about 38.3 MB (40,169,188 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | no internet; notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `e040fb9792c0c88554104f85dce14f4710757b749e3c50fd0ab771c3a764c4d1` |

This build is from branch `feat/alarm-reminders` (not merged yet) and adds the setting Reminders > "Ring reminders as an alarm".

Only the latest build is kept here. An older APK is kept only when the app version changes.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
