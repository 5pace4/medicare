# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` (build 2) |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-11-29 |
| Size | about 38 MB (39,683,240 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | no internet; notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `5b21018765f959277a919e9fd869adcff1919660dd586ffd845e53d65f5ea77e` |

What is new in build 2: doctor visits (appointments with reminders, symptoms, questions, share summary, follow-up), a welcome screen and Profile, a new look with a fixed blue header band, and swipe-to-delete with Undo for symptoms and questions.

## Builds

| Build | File | Built | Size | SHA-256 |
| --- | --- | --- | --- | --- |
| 2 (latest) | `medicare-latest.apk` | 2026-11-29 | 39,683,240 bytes | `5b21018765f959277a919e9fd869adcff1919660dd586ffd845e53d65f5ea77e` |
| 1 | `medicare-0.1.0-build1.apk` | 2026-11-28 | 36,688,628 bytes | `700f35ba957c8af3083b620d0c7746c4fc521f5d49e1aa93f3482508d4793972` |

Both builds are app version 0.1.0 (versionCode 1), so Android installs build 2 over build 1 as an update and keeps your data. The build number is only in the file names and this page.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
