# Medicare

A medicine reminder app for Android that works **completely offline**. Add your medicines, set when to take them, get a notification at dose time, and mark each dose as taken or skipped. Everything stays on your phone: no account, no ads, no analytics. The only thing that ever uses the internet is the optional workout map (see [Privacy](#privacy)); medicines, reminders and backups never do.

> **Not a medical device.** Medicare only reminds you. It gives no dosage advice and diagnoses nothing. Follow your doctor's instructions.

<p>
  <img src="doc/screenshots/today.png" width="220" alt="Today with the day strip, progress card, upcoming and missed doses">
  <img src="doc/screenshots/plan.png" width="220" alt="My plan: medicines, activities and workouts with their dose times">
  <img src="doc/screenshots/visits.png" width="220" alt="Doctor visits with symptoms and questions">
</p>

## Features

- **Today** — a progress card, then upcoming doses grouped by time of day (Morning, Noon, Evening, Night), missed doses highlighted below them, completed doses last. One tap for _Taken_ or _Skip_, and _Undo_ if you slip.
- **Reminders that fire on time** — exact-time notifications with **Taken / Snooze / Skip** buttons that work even when the app is closed. Choose to be reminded at dose time or 5 to 60 minutes before. Turn on _Ring reminders as an alarm_ and they ring on the alarm volume with a 60-second tone, even in silent mode.
- **Flexible schedules** — several times per day, every day, every N days, chosen weekdays or as needed, with a start date and an end date or duration.
- **Doctor visits** — note an appointment with the doctor, hospital and branch address, and get reminders (at the time, 1 hour, 3 hours, 1 day or 2 days before). Write down the symptoms to tell the doctor (how strong, how many days), even before you decide to book; list the questions to ask and tick them off; add notes after the visit; share a summary with your current medicines; book a follow-up that copies what is still open. Today shows the visits for today and tomorrow.
- **Activities** — an exercise, a walk or study time can be scheduled and reminded like a medicine, shown in their own Today section with a _Done_ button. They never count toward your medicine adherence.
- **Workouts** — record a walk, run or cycle with GPS (a notification keeps it recording with the screen off): distance, time, pace, splits, top speed, a drawn route and a share picture. Steps come from the phone's step counter. Finished workouts delete themselves after a time you choose (1 week by default). The route can sit on a map, see below.
- **Maps that work offline** — in _Profile > Workouts > Offline maps_ download a country once (Bangladesh is 77 MB) and the route is drawn on a street map with **no internet at all**, live while you walk and on the share picture. Downloads carry on when you leave the app or close it. When the phone is online you can let it use the more detailed internet map instead; with no signal it falls back to the downloaded one.
- **Pull to refresh** — pull any main list down (Today, My plan, Visits, History, Workouts) to check for changes.
- **Your name and profile** — the first launch asks only for a name (you can skip it) to greet you; there is no account. The round avatar opens Profile, with your name and every setting. A fixed blue band at the top of each tab keeps the avatar in reach.
- **History** — adherence percentage, streak and a colour-coded calendar; tap a day to see what happened.
- **Backup and restore** — save everything to a file (optionally protected with a passphrase) and send it to Drive, WhatsApp or Files. Restore by merging into or replacing what is on the phone. This is the only way to move to a new phone, so use it.
- **English and Bangla**, light and dark theme, large touch targets, screen-reader labels.

## Download and install

1. Download **[apk/medicare-latest.apk](https://github.com/5pace4/medicare/raw/main/apk/medicare-latest.apk)** on your phone. Version, size and checksum are in [apk/VERSION.md](apk/VERSION.md).
2. Open the file. Android asks you to allow installing from this source (_Settings > Install unknown apps_); allow it for the browser or file manager you used.
3. If Play Protect warns that the app is unrecognised, that is because it is not published on Google Play. Choose _Install anyway_.
4. Open Medicare and add your first medicine. When asked, **allow notifications** and **allow exact alarms**, otherwise reminders may be late.

**Designed for:** Android 7.0 and newer (up to the latest), on 32-bit and 64-bit ARM phones. The APK is about 27 MB (the map engine is most of the size). It does not run on x86 devices. Only the newest Android versions have been tried so far, so please report problems on older phones.

**If reminders are late or missing**, some manufacturers (Xiaomi, Oppo, Vivo, Huawei, Samsung) stop apps in the background to save battery. In the phone settings, set Medicare's battery use to _Unrestricted_ (or _No restrictions_) and, where available, allow _Autostart_.

To check the download, compare its SHA-256 with the one in [apk/VERSION.md](apk/VERSION.md).

## Privacy

- All data lives in a database on the phone. There is no server.
- Medicines, schedules, doses, visits and backups never touch the internet. The app holds the `INTERNET` permission for one reason only: the optional workout map. Downloading a country map fetches one file from this project's GitHub releases; the internet map asks for small map pictures of the area on screen. Your route, workouts and health data are never sent. With the map switched off, or with a downloaded map and no signal, the app uses no internet at all.
- Location is used only while you record a workout and stays on the phone. Steps use the phone's step counter ("Physical activity" permission, asked once).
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

Built with Expo (React Native), TypeScript, SQLite (`expo-sqlite` + Drizzle), and its own small navigator. Notifications use `expo-notifications`; maps use MapLibre (vector tiles from OpenStreetMap data). Small local Kotlin modules handle step counting, map downloads and screen insets. No analytics or crash-reporting SDK, no paid service.

## Project layout

```
src/domain/      pure logic: schedules, reminders, backup format and encryption (most tests)
src/features/    medicines, doses, backup, visits, workouts
src/notifications/  scheduling and the Taken / Snooze / Skip buttons
src/screens/, src/components/, src/navigation/, src/locales/
doc/             progress, architecture, decisions (ADRs), testing notes
```

More: [doc/README.md](doc/README.md) (index), [doc/architecture.md](doc/architecture.md), [doc/adr/](doc/adr/), [doc/progress.md](doc/progress.md).

## Status

An early version for real-world testing. The reminder pipeline, backup and restore have been checked on an Android 17 emulator and in first tests on real phones, not yet across many manufacturers and Android versions. Workouts, offline maps and step counting are new: the maps were tested on an emulator and first real walks, and step counting is still being verified on real phones; see [doc/testing.md](doc/testing.md) for exactly what was and was not tested. Bug reports with the phone model and Android version are very welcome.

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first; the app must stay offline-only.

## License

Free for **noncommercial** use under the [PolyForm Noncommercial License 1.0.0](LICENSE). You can read, run, change and share the code for personal use, learning, research, charities and similar purposes. **You may not use it commercially.** This makes the source freely available but, strictly speaking, it is not "open source" in the OSI sense, because that definition does not allow restricting commercial use.

Third-party libraries keep their own (permissive) licenses; see [doc/dependencies.md](doc/dependencies.md).
