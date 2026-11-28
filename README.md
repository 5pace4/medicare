# Medicare

A medicine reminder app for Android that works **completely offline**. Add your medicines, set when to take them, get a notification at dose time, and mark each dose as taken or skipped. Everything stays on your phone: no account, no ads, no analytics, and the release build has no internet permission at all.

> **Not a medical device.** Medicare only reminds you. It gives no dosage advice and diagnoses nothing. Follow your doctor's instructions.

<p>
  <img src="doc/screenshots/today.png" width="200" alt="Today screen with progress card and upcoming doses">
  <img src="doc/screenshots/today-missed.png" width="200" alt="Missed dose highlighted, completed doses below">
  <img src="doc/screenshots/medicines.png" width="200" alt="Medicines list with dose times">
  <img src="doc/screenshots/history.png" width="200" alt="History with adherence and calendar">
</p>

## Features

- **Today** — a progress card, then upcoming doses grouped by time of day (Morning, Noon, Evening, Night), missed doses highlighted below them, completed doses last. One tap for _Taken_ or _Skip_, and _Undo_ if you slip.
- **Reminders that fire on time** — exact-time notifications with **Taken / Snooze / Skip** buttons that work even when the app is closed. Choose to be reminded at dose time or 5 to 60 minutes before.
- **Flexible schedules** — several times per day, every day, every N days, chosen weekdays or as needed, with a start date and an end date or duration.
- **Doctor visits** — note an appointment with the doctor, hospital and branch address, and get reminders (at the time, 1 hour, 3 hours, 1 day or 2 days before). Write down the symptoms to tell the doctor (how strong, how many days), even before you decide to book; list the questions to ask and tick them off; add notes after the visit; share a summary with your current medicines; book a follow-up that copies what is still open. Today shows the visits for today and tomorrow.
- **Your name and profile** — the first launch asks only for a name (you can skip it) to greet you; there is no account. The round avatar opens Profile, with your name and every setting. A fixed blue band at the top of each tab keeps the avatar in reach.
- **History** — adherence percentage, streak and a colour-coded calendar; tap a day to see what happened.
- **Backup and restore** — save everything to a file (optionally protected with a passphrase) and send it to Drive, WhatsApp or Files. Restore by merging into or replacing what is on the phone. This is the only way to move to a new phone, so use it.
- **English and Bangla**, light and dark theme, large touch targets, screen-reader labels.

## Download and install

1. Download **[apk/medicare-latest.apk](https://github.com/5pace4/medicare/raw/main/apk/medicare-latest.apk)** on your phone. Version, size and checksum are in [apk/VERSION.md](apk/VERSION.md).
2. Open the file. Android asks you to allow installing from this source (_Settings > Install unknown apps_); allow it for the browser or file manager you used.
3. If Play Protect warns that the app is unrecognised, that is because it is not published on Google Play. Choose _Install anyway_.
4. Open Medicare and add your first medicine. When asked, **allow notifications** and **allow exact alarms**, otherwise reminders may be late.

**Designed for:** Android 7.0 and newer (up to the latest), on 32-bit and 64-bit ARM phones. It does not run on x86 devices. Only the newest Android versions have been tried so far, so please report problems on older phones.

**If reminders are late or missing**, some manufacturers (Xiaomi, Oppo, Vivo, Huawei, Samsung) stop apps in the background to save battery. In the phone settings, set Medicare's battery use to _Unrestricted_ (or _No restrictions_) and, where available, allow _Autostart_.

To check the download, compare its SHA-256 with the one in [apk/VERSION.md](apk/VERSION.md).

## Privacy

- All data lives in a database on the phone. There is no server.
- The release app declares no `INTERNET` permission, so it cannot send anything anywhere. The build script checks this.
- Backups are files you create and share yourself. With a passphrase they are encrypted (scrypt + AES-256-GCM); without one they are readable JSON.

## Build from source

You need Node.js 22 or newer, a JDK 17+ and the Android SDK (Android Studio installs both).

```bash
npm install
npm run android                                  # debug build on an emulator or phone
npm test && npm run lint && npm run typecheck    # checks
cd android && ./gradlew assembleRelease          # release APK (needs `npx expo prebuild` first)
```

Step by step for Windows, with emulator tips: [doc/running.md](doc/running.md).

Built with Expo (React Native), TypeScript, SQLite (`expo-sqlite` + Drizzle), and its own small navigator. Notifications use `expo-notifications`. No analytics or crash-reporting SDK, no paid service.

## Project layout

```
src/domain/      pure logic: schedules, reminders, backup format and encryption (most tests)
src/features/    medicines, doses, backup
src/notifications/  scheduling and the Taken / Snooze / Skip buttons
src/screens/, src/components/, src/navigation/, src/locales/
doc/             progress, architecture, decisions (ADRs), testing notes
```

More: [doc/README.md](doc/README.md) (index), [doc/architecture.md](doc/architecture.md), [doc/adr/](doc/adr/), [doc/progress.md](doc/progress.md).

## Status

An early version for real-world testing. The reminder pipeline, backup and restore have been checked on an Android 17 emulator and in first tests on real phones, not yet across many manufacturers and Android versions; see [doc/testing.md](doc/testing.md) for exactly what was and was not tested. Bug reports with the phone model and Android version are very welcome.

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first; the app must stay offline-only.

## License

Free for **noncommercial** use under the [PolyForm Noncommercial License 1.0.0](LICENSE). You can read, run, change and share the code for personal use, learning, research, charities and similar purposes. **You may not use it commercially.** This makes the source freely available but, strictly speaking, it is not "open source" in the OSI sense, because that definition does not allow restricting commercial use.

Third-party libraries keep their own (permissive) licenses; see [doc/dependencies.md](doc/dependencies.md).
