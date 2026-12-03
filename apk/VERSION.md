# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-12-03 |
| Size | 38.36 MB (40,218,868 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | no internet; notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `2f51990a27f7d5757b0c4cc8f10ff56609183c4caa2b17a8b971a982957c4a85` |

This build uses **Activities** instead of **Habits** in the English and Bangla interface. It also includes the "Ring reminders as an alarm" setting (alarm volume, 60 second tone, works in silent mode).

Only the latest build is kept here. An older APK is kept only when the app version changes.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
