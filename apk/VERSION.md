# Latest APK

| | |
| --- | --- |
| File | `medicare-latest.apk` (build 3) |
| App version | 0.1.0 (versionCode 1) |
| Built | 2026-11-29 |
| Size | about 38 MB (39,683,868 bytes) |
| Android | 7.0 (API 24) and newer |
| CPU | 64-bit ARM (arm64-v8a) and 32-bit ARM (armeabi-v7a) in one file |
| Permissions | no internet; notifications, exact alarms, vibration, boot completed (to restore reminders after a restart) |
| SHA-256 | `12852cf1f20b8942eb13db119ebfdb994cbdc3c87bc0e1fa5b675ec5a9a7ff8e` |

What is new in build 3: when you add a visit, the symptoms you noted earlier are no longer added automatically. The form lists them and you tick the ones that belong to that visit (useful when the visit is for someone else).

## Builds

| Build | File | Built | Size | SHA-256 |
| --- | --- | --- | --- | --- |
| 3 (latest) | `medicare-latest.apk` | 2026-11-29 | 39,683,868 bytes | `12852cf1f20b8942eb13db119ebfdb994cbdc3c87bc0e1fa5b675ec5a9a7ff8e` |
| 2 | `medicare-0.1.0-build2.apk` | 2026-11-29 | 39,683,240 bytes | `5b21018765f959277a919e9fd869adcff1919660dd586ffd845e53d65f5ea77e` |
| 1 | `medicare-0.1.0-build1.apk` | 2026-11-28 | 36,688,628 bytes | `700f35ba957c8af3083b620d0c7746c4fc521f5d49e1aa93f3482508d4793972` |

Build 2 added doctor visits, the welcome screen and Profile, and the new look with the fixed blue header band.

All builds are app version 0.1.0 (versionCode 1), so Android installs a newer build over an older one as an update and keeps your data. The build number is only in the file names and this page.

Check the download on a computer:

```bash
sha256sum medicare-latest.apk      # Linux, macOS, Git Bash
certutil -hashfile medicare-latest.apk SHA256   # Windows
```

This build is signed with a debug key, not a store key. If a later build is signed differently, Android will ask you to uninstall the old one first: use _Settings > Backup and restore_ to save your data before that.
