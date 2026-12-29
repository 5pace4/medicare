# Changelog

Newest first. One entry per working session.

## 2026-12-29 (photo background on the share picture)

- **Photo behind the share picture.** On the share screen, "Use a photo from my gallery" opens the system picker (images only) and the chosen photo becomes the whole background of the card, in the style of fitness-app overlays: brand and date top-left, sport and highlight under them, the route as a bare line (soft dark outline, no panel or map) bottom-left, and distance, time, steps (or moving time), pace and speed stacked on the right in white with a shadow; a soft shade top and bottom keeps the text readable on any photo. "Choose another photo" and "Remove the photo" return to the blue card. With a photo the map and the "Hide where I was" switch are not used (no map is drawn). No new dependency and no new permission: the picker is `File.pickFileAsync` from `expo-file-system` (already used for backups), which uses Android's system picker. The photo is only held in memory while the screen is open, is never copied or stored, and goes nowhere except into the picture the person chooses to share. `RouteMap` got a `bare` mode; `WorkoutShareCard` a `photoUri` prop.
- Checked on the emulator: the system picker lists the images, the chosen photo fills the card with the route and figures over it, and the captured picture reaches the Android share sheet. Not yet tried on a real phone (large camera photos, portrait and landscape shots).

## 2026-12-29 (README banner)

- **Promotional banner** at the top of the README (`doc/screenshots/banner.png`, 1600x800): app name, tagline, four chips and five phone screens (History, My plan, Today, Visits, a workout route on the offline map). Built from emulator screenshots (demo profile) laid out in HTML and rendered with headless Edge; the separate screenshot row is replaced by it. New captures `history.png` and `workout-map.png` kept in `doc/screenshots/`.

## 2026-12-29 (medicine name suggestions)

- **Medicine name autocomplete.** Typing 2+ letters in the New medicine name field shows up to 5 suggestions below it (brand or generic name, generic and form on the second line). Tapping one fills the name and the form. Hidden for activities, for an exact match and when editing until the person types. The list is a bundled, hand-compiled file (`src/lib/medicine-catalog.json`, 152 entries, about 12 KB): common Bangladeshi brands (Napa, Ace, Seclo, Sergel, Maxpro, Napa Extra, ...), common international brands and generic names. No network, no new dependency. It is a typing aid only: no dose, strength or equivalence claim is made. Pure search `searchCatalog` in `src/domain/medicine-catalog.ts` (name prefix, then generic prefix, then word start), 11 tests. Checked on the emulator: "nap" lists Napa, Napa Extra, Naprosyn, Naproxen; tapping Napa fills "Napa" and keeps Tablet.

## 2026-12-28 (step count fix)

- **Share card shows steps.** The second figure on the share picture is the step count when the phone counted any (more than 0); otherwise it stays moving time. Steps were confirmed working on the owner's phone after the sensor-watching fix below.
- **README** rewritten for the current app (activities, workouts, offline maps, background downloads, pull to refresh, the internet permission now used by the map only); new Today, My plan and Visits screenshots, old ones removed. Still to retake: History, a workout on the offline map, Offline maps (the emulator hung).
- **Steps showed 0 on a real phone** (2.2 km workout, permission granted). The step counter was read once at start and once at finish; on some phones the counter only counts or reports a fresh value while something is registered with it, so the two readings were equal. The native module now keeps the sensor registered (no batching delay) for the whole workout: `startWatching` when recording starts or resumes, `stopWatching` after the finishing reading at pause or finish, and again when the app is reopened during a recording (`reviveRecording`). `read` returns the newest watched value (waits up to 4 s for the first), else falls back to one reading. Not verifiable on the emulator (no step sensor); needs a walk on the phone.

## 2026-12-10 (map choice, background downloads)

- **Pull to refresh.** Pull down on Today, My plan, Visits, History or Workouts to refresh: the reminder window is rebuilt from the database (`syncReminders` forced), "now" and today are read again, and the screen's queries run again. For changes made outside the screen (a reminder button used while the app was closed, midnight passing, a restore). `src/lib/refresh.ts` (tick + stamp store), `src/components/PullRefresh.tsx` (`usePullRefresh`).
- **Map choice is automatic.** With the internet map allowed and the map service reachable, the detailed online map is drawn; with no signal (or the switch off) a downloaded country covering the place is drawn; otherwise a plain background with the route. Reason: the downloaded file stops at zoom 13 to stay near 77 MB, the online map goes deeper. Reachability is a 3 s `HEAD` request to the map style (`src/lib/connectivity.ts`, cached 30 s, rechecked every 60 s while a map is on screen, never sent when the internet map is off); the downloaded map draws at once and the online one takes over when the check succeeds. Pure rule `chooseMapKind` (4 tests). Turning "Show a map on finished workouts" on also turns the internet map on (can be switched off); the switch is now "Use the detailed internet map when connected", with a hint line.
- **Downloads continue in the background.** A download used to stop when the app was left (it ran inside the app process). Now Android's own DownloadManager does the work (local Kotlin module `modules/map-download`, no new dependency): it continues with the app left or closed, retries after a lost connection, and shows a progress notification. A `<id>.dl` marker in `documents/maps` lets a restarted app pick the download up again; the finished file is moved from the app's external folder into `documents/maps`. Pause and Resume are removed (the system service cannot pause); a failed download has "Try again"; "Waiting for a connection…" shows while it retries.

## 2026-12-10 (offline country maps)

- **Offline maps.** Workouts now use a MapLibre vector map (`LiveMap`) with a Google-like street style. Settings > Workouts has a new Offline maps list: Download, Pause, Resume, Cancel, Delete per country, with sizes and progress. A downloaded country (PMTiles file in `documents/maps`) draws with no internet at all, including live tracing; fonts and icons are bundled in the app. New switch "Use the internet map where no downloaded map covers the place" (off by default). ADR-0008.
- Tested on the emulator with Wi-Fi and data off: the Bangladesh file (77 MB, zoom 13) draws Dhaka at country scale and streets, buildings and road names at street scale under the route.
- **Share image.** The map is now a still picture made by the map engine with the route drawn in; falls back to the plain route card when no map can be made.
- **Removed:** the raster `TileMap`, `tile-cache`, and `domain/map-tiles` (with tests). The zoom buttons step from the current zoom; a one-point route no longer errors.
- **Step counting (workouts).** Always on, no setting: a workout counts steps with the phone's step counter (works indoors, almost no battery), live on the recording screen and on the finished workout's detail. Android does not allow "Physical activity" to be granted at install, so the system prompt is shown once when the workout screen opens, right after the location prompt; if it is declined (or the phone has no step counter) the workout simply has no steps. Local Kotlin module `modules/step-counter` (reads `TYPE_STEP_COUNTER` once at start, pause, resume and finish; no new dependency, nothing stored or sent), pure logic `src/domain/steps.ts`, migration `0006` (`workouts.steps`, `steps_base`), `ACTIVITY_RECOGNITION` in the manifest. Steps taken while paused are not counted; a phone restart mid-workout loses only that stretch. Not shown on the share card; not used as a distance fallback yet. Needs a real phone to verify (the emulator has no step counter).
- **Offline maps screen.** Profile > Workouts has an "Offline maps" row (names and size of what is on the phone) that opens its own screen, built for a long list: the list loads when the screen opens; maps on the phone come first with a green "Downloaded" flag and no Download button (Delete asks for confirmation; "Update" replaces the flag when a newer file is published); the rest are grouped by continent with the country flag, size and a Download button, with progress, Pause, Resume and Cancel inline; a search box appears from 8 maps on. Catalog entries gain optional `iso` (flag) and `region` (group). Pure helpers `flagEmoji`, `groupAvailable`, `hasUpdate` (16 tests). Tested on the emulator against the live release: list, delete, real download with pause and resume.
- **Country maps published.** GitHub release `maps` on the project repository holds `bangladesh.pmtiles` (76,923,229 bytes, zoom 13) and `index.json`; "Show available maps" now lists Bangladesh and the file downloads from the release.
- **APK size.** Native libraries are now stored compressed in the APK (`expo.useLegacyPackaging=true` in `plugins/release-size.js`). MapLibre adds two native libraries (arm64 10.8 MB, armeabi-v7a 7.9 MB uncompressed), so the earlier "+8 MB" estimate was for one ABI.
- Pure logic `src/domain/offline-maps.ts` (catalog validation, pack choice by position, sizes), 9 tests. New dependency `@maplibre/maplibre-react-native` (MIT).
- Not yet done: country files are not published (the Download list stays empty until a GitHub release `maps` with `index.json` exists), real-phone test, dark theme and Bangla layout of the new Settings section, APK size measurement for the release build.

## 2026-12-10 (header name, share card, workout clean-up)

- **No greetings.** "Good morning / Good night" is gone everywhere. The header on Today shows the date over the person's first word of the name ("Tofayel Ahmmed" shows "Tofayel"); with no name set it shows "Medicare". `useGreeting` and the `greeting.*` strings were removed.
- **Share card.** The "Done" badge is gone; the date moved to the top-right corner opposite the logo. The stats are now a 2 x 2 grid: time, moving time, average pace, average speed (the map is 140 px tall to make room).
- **Share card redesign.** Fade from the logo blue to a deeper blue with a soft disc and two thin rings (SVG, no picture files); sport as a pill with a mint dot, the recognition line as a mint "★ ..." beside it; the route; the distance as the one big number with a mint unit; the four figures in a frosted panel with dividers. With no route the number grows and sits in the middle. New palette roles `bandPanel`, `bandShade`, `bandAccent`.
- **"Hide where I was"** replaces "Hide my start and end" (shown only when the map is on, on by default): the card then shows only the shape of the whole route as a thin white line on the blue, with no map, so nothing reveals where it was. Off draws the route on the map. `trimRoute` (200 m trim) is removed.
- **Start button.** The workout Start is now a round button inside three broken rings that keep turning (`StartButton`, SVG + `Animated`, no dependency): dim and slow while GPS is still searching, bright and faster once there is a good lock, a small press squash, still when the phone's reduce-motion setting is on. The Cancel button on that screen is gone (the back arrow does it) and the map above is shorter so the button fits on a small phone.
- **Share card route.** On the plain (no map) card the route sits on a frosted panel over a made-up street grid that is identical for every workout, so it looks like a map but carries no place; start (mint) and end (white) dots with a small legend.
- **Ready screen.** The Start button is pinned to the bottom, the map takes all the space left (TileMap with no fixed height fills its parent), the sport switch is on top. The GPS card, the accuracy text and the "Start anyway" button are gone (it flashed on and off as the accuracy changed): Start always works, because fixes worse than 25 m are dropped while recording anyway; the rings dim and slow until there is a good lock (under 20 m). No status text is shown while the position is unknown.
- **Offline map (tile cache).** Map tiles are now saved on the phone as they are viewed (`src/lib/tile-cache.ts`, 60 MB cap, oldest removed first; 4 downloads at a time), plus a quiet ring around the live view and two zoom levels out. With no connection the map shows wherever the phone has been online before; new areas stay blank with the route drawn on the plain background. ADR-0007 addendum. A downloadable country map is not built (see ADR).
- **Workout detail.** Export GPX removed (not needed, and nobody asked for the file after the first version); the screen has Share image and Delete only. `toGpx` and `export.ts` are deleted; git history has them if it is ever wanted again.
- **Automatic clean-up.** New setting Profile > Workouts > "Keep finished workouts": 1 week (default), 1 month, 3 months, forever. Older finished workouts and their GPS points are deleted at app start and when the choice changes, so the database does not fill up (raw points are about 150 KB per hour). Pure rule `keepCutoff` (4 tests) and `deleteWorkoutsEndedBefore` (1 test). A workout in progress is never deleted. Workout map and keep time share one settings screen, now titled "Workouts".

## 2026-12-09 (Workouts, branch `feat/workouts`)

A walk, run or ride recorded with GPS, shown on a route, with totals and splits and a GPX file to share. Decided with the owner: third switch in My plan (Medicines | Activities | Workouts), cycling and GPX in the first version, accuracy first, a bundled offline map later (see `doc/backlog.md`).

- **Accuracy rules (pure, tested: `src/domain/workout.ts`, 26 tests).** A fix is used only if its reported accuracy is 25 m or better; a fix implying an impossible speed for the sport (walk 4, run 9, cycle 25 m/s) is dropped; a fix closer than 3 m to the last kept one is standing-still jitter and is dropped, while slow real movement still adds up. Distance is the sum of kept steps (haversine). Moving time excludes stretches slower than 0.5 m/s. Splits per kilometre are interpolated at the exact boundary. Climb uses 3 m hysteresis. Routes are stored as rows and can be encoded as 1e-6 polylines for compact backup.
- **Recording (`src/features/workouts`).** `expo-location` foreground service (`location-task.ts`, defined at app entry like the reminder task) writes each batch of fixes straight to SQLite, so a recording survives the app being swiped away; opening the Workouts tab restarts GPS if a workout was left recording. Foreground permission only, no background location. Pause stops GPS and the service; resume starts them again. Migration `0005` adds `workouts` and `workout_points`.
- **Screens.** Workouts list (totals, in-progress button), recording screen (wait for a good lock of 20 m or better, "Start anyway" after 30 s; live time, distance, pace and route; pause/resume/finish), workout detail (route, distance, time, average pace and speed, moving time, top speed, splits, GPX export, delete). The route is drawn with `react-native-svg` on a plain background (north up, true shape): no map tiles yet. English and Bangla.
- **Dependency.** `expo-location` 58.0.24 (MIT, released 2026-12). Adds the location and foreground-service permissions, no `INTERNET`.
- **Optional online map (ADR-0007).** The owner chose an online map over a bundled one (a worldwide map is too big; the MapLibre engine alone adds about 8 MB). Settings > Workout map: "Show a map on finished workouts" and "Live map while recording", both off by default. Only OpenStreetMap tile pictures are requested, by tile number; route and results are never sent. No new dependency: `src/domain/map-tiles.ts` (Web Mercator, tile selection, 12 tests) and `TileMap` (RN `Image` tiles + SVG route). Recording never needs the map. **The release build now keeps `INTERNET`** (plugin renamed `release-permissions`, `check:manifest` and CLAUDE.md updated). No elevation graph or climb figure: phone GPS altitude is not accurate enough.
- **Share image.** Workout detail > Share image opens a designed 3:4 card (logo-blue background, soft shapes, a green "Done" badge, sport and date, a line of recognition when earned, the route on the map or plain background, a big distance number, time and average pace). "Hide my start and end" (on by default) leaves 200 m off both ends of the route in the picture so home is not shown. The recognition line comes from `workoutHighlight` (longest yet, fastest yet, 5 km, 10 km, half and full marathon distance; compared with earlier workouts of the same sport). The card is captured at 1020 x 1275 px with `react-native-view-shot` (new dependency, MIT) and sent to the share sheet; with the map on, it waits for the map pictures to load (up to 8 s). Domain: `trimRoute`, `workoutHighlight` (9 tests).
- Workout map settings are now on/off switches, the recording screen keeps Pause and Finish pinned at the bottom (the map takes the space left), About text no longer says "no internet permission".
- **Build mistake caught on the emulator:** copying the project to the short build folder with `robocopy /XD android` also skipped every `node_modules/*/android` folder, so `expo-location` was not compiled in and the first workouts APK would have crashed on start ("Cannot find native module ExpoLocation"). Exclude only the top-level android folder by full path, and test the debug build on the emulator before sharing an APK.
- Not yet: backup of workouts, tile caching, auto-pause, distance across pauses, saving the card straight to the gallery (the share sheet is used). Not verified outdoors on a real phone.

## 2026-12-03 (Activities wording)

Changed the user-facing term from **Habits** to **Activities** in English and the corresponding Bangla labels. Internal task naming and data kinds stay unchanged. Rebuilt the release APK with this wording and updated `apk/medicare-latest.apk` and its version details; the release manifest check passed. The APK remains over the 10 MB size budget and was not device-tested.

## 2026-12-03 (tasks and routines, branch `feat/tasks`)

**Wording and the + on Today (later the same day).** The people-facing word is now **Habits**, not "tasks" (owner's request for a more motivating word that fits a health app); English and Bangla (অভ্যাস). The code still says task (`kind = 'task'`, `addTask`), only the strings changed. The + on Today now opens a small sheet, **What do you want to add?** with Medicine and Habit (`AddChooser`), medicine first; the My plan tab still adds whichever kind its switch shows. When medicines are on the Today card, one more line says how the habits are going ("Habits: 1 of 3 done").

**Tasks.** Exercise, a walk, study time or anything else the person wants a reminder for, scheduled like a medicine: times of day, every day, chosen weekdays or every N days, start and end date, an optional target such as "30 min". Decided with the owner: tasks live beside medicines, have their own section on Today, and never count toward medicine adherence.

- **One pipeline, not two.** `medications.kind` is `medicine` or `task` (migration 0004; `dose_events.kind_snapshot` keeps history right after a delete). Schedules, due items, missed detection, snooze, skip and notifications are the same tested code. `listActiveMedications` defaults to medicines, so the doctor-visit summary never lists tasks.
- **My plan tab.** The Medicines tab is now "My plan" with a switch **Medicines | Tasks**. The task form is the medicine form without form and dose: name, colour, optional target, schedule; "as needed" is left out because it would never remind.
- **Today.** The progress ring, day dots and sections are medicines only. Tasks have their own section under the doses ("Tasks · 1 of 3 done") with a "Done" circle and "Done at 21:43". On a day with only tasks the big card follows the tasks ("All tasks done for today") instead of "Nothing scheduled"; the empty state offers both "Add your first medicine" and "Add a task".
- **History.** Adherence, streak and calendar colours are medicines only; the chosen day lists its tasks apart.
- **Reminders.** Tasks get their own channel (`task_reminders`, Android cannot change a channel later) and their own buttons (**Done** / Snooze / Skip). The "Ring reminders as an alarm" setting covers tasks too. A snooze keeps the kind (it is in the notification data, because the headless task has no preferences).
- **Backup.** `kind` and `kindSnapshot` are optional in the file and default to medicine, so every older backup still imports (schema version stays 2).
- Strings in English and Bangla. 274 tests pass (new: kind and defaults, task without dose, listing by kind, backup defaults, task channel and buttons).

Checked on the emulator: the switch, adding a task, the list, Today with a task (mixed with a medicine and alone), marking it done. Not checked: reminders actually ringing, killed app, reboot, Bangla, TalkBack, a real phone. Later: streak per task and quick-start templates (Exercise, Walk, Water, Study, Meditate).

## 2026-12-03 (Doctors page with dummy data, branch `feat/doctors-directory`)

The Visits tab has a switch **Visits | Doctors**. Doctors is a **read-only directory** (the person does not add doctors) showing **made-up sample data** (`src/features/doctors/sample-data.ts`, announced by a banner on screen) until the real database exists.

- **First page:** a search box with suggestions as you type (specialties, hospitals, areas, doctors; your own matching rules in `src/domain/doctors.ts`) and the specialty cards with doctor counts. Nothing else, no doctor list.
- **A specialty opens a new page** (`doctorList` route) with its doctors and **one search box**: typing narrows the list at once and drops down matching hospitals and areas (with the biggest ones offered when the box is focused and empty); choosing one becomes a removable chip under the box, next to an "Open today" toggle. A hospital or area chosen on the first page, or a submitted search, opens the same page with that filter set.
- **Doctor card, same lines on every card:** name; rank and specialty (for example "Professor · Cardiology", the specialty left out inside a specialty's own list); degrees; small badges for years of experience (worked out from the year the doctor started practising, so it never goes stale) and "Open today"; then hospital and area, then chamber days and times, each with an icon.
- **Doctor page** (`doctor` route): specialty, qualifications, each place with address, chamber days and times, "Open today" line, Call (only when a phone is given), Booking page (link-out, only when given) and "Book a visit", which opens the new-visit form already filled in (doctor, specialty, hospital, address, phone).
- Pure logic with tests (15): filtering with hospital, area and open-today applied to the same place, counts per specialty, facets, typing suggestions that rank names starting with the text first. Strings in English and Bangla; the specialty list has Bangla names.
- `Segmented` can hide its colored dots (used for the plain Visits | Doctors switch).

Checked on the emulator: first page, specialty opening a new page, dropdown lists. Not checked: Bangla, TalkBack, small phones, dark theme. No network code, no new dependency. Replaces the earlier idea of an add-doctor form; the real data source is still open.

## 2026-11-29 (alarm reminders merged)

`feat/alarm-reminders` merged into `main`; the branch APK is now `apk/medicare-latest.apk` (40,169,188 bytes, version 0.1.0). The owner confirmed the alarm tone rings on a real phone. A custom alarm sound (phone's alarm picker, 60 s limit) was designed but not built: it goes to its own branch later, notes in `doc/backlog.md` (feature 8).

## 2026-11-29 (alarm build on the branch)

Release APK built from `feat/alarm-reminders` and committed to that branch as `apk/medicare-latest.apk` (40,169,188 bytes, version 0.1.0, versionCode 1, no `INTERNET`, alarm tone present) so it can be downloaded and tried on a real phone before the merge. Merging brings it into `main` as the latest APK.

## 2026-11-29 (alarm reminders, branch `feat/alarm-reminders`)

**"Ring reminders as an alarm".** New checkbox on Settings, Reminders, right under "Remind me" (off by default). When ticked, every reminder (medicine doses and doctor visits) rings as an alarm: its own notification channel `alarm_reminders` with audio usage ALARM, so it plays on the alarm volume and still sounds when the ringer is on silent or mute, like a clock alarm (it stays quiet only if the alarm volume is 0 or Do Not Disturb blocks alarms). The tone is a 60 second beep pattern (`assets/sounds/alarm.wav`, made by `scripts/make-alarm-sound.js`, so no third-party sound), about 0.5 MB in the APK (Android stores .wav uncompressed); acting on the reminder (Taken, Snooze, Skip, swipe away) stops it. Unticked: the normal channels, a plain notification. A separate channel was needed because Android cannot change a channel's sound after it is created. Switching the checkbox re-schedules every reminder; each scheduled reminder carries an `alarm` flag so a snooze (also from the headless task) rings the same way. The setting is saved in the backup file (`reminder_as_alarm`). On Android 7 (no channels) the notification itself carries the sound. Not the phone's own alarm ringtone: looping that for a minute would need a custom alarm service with its own boot handling; the bundled tone keeps the existing, tested reminder pipeline.

**Build detail that matters:** release builds shrink resources and the tone is only looked up by name at runtime, so the first release build silently dropped it (APK only 5 KB bigger). `plugins/keep-alarm-sound.js` now writes `res/raw/medicare_keep.xml` with a keep rule; it must not be called `keep.xml`, because React Native's Gradle plugin generates that file and one overwrites the other. The tone is in the APK again (480 KB, +0.5 MB in total). The release APK is ARM only and does not start on the x86_64 emulator (expected), so the emulator check used a debug build.

**Checked:** unit test for the channel choice; typecheck, lint and tests pass; on the emulator the checkbox sits right under "Remind me" with no note, ticking it creates the channel `alarm_reminders` with audio usage ALARM, importance 5 and sound `raw/alarm` (`dumpsys notification`). **Not checked:** actual sound (cannot be heard on the emulator), killed app, reboot, silent mode on a real phone, Do Not Disturb. Needs a try on a real phone before it is trusted.

## 2026-11-29 (latest APK: share changes)

New `apk/medicare-latest.apk` from `main`: **39,684,920 bytes**, version 0.1.0 (versionCode 1), no `INTERNET` permission. Adds the short "Share" label and the "Include your medicines?" question when sharing a visit. Replaces the previous file (only the latest is kept). Not yet installed on a phone.

## 2026-11-29 (short Share label, branch `fix/share-label`)

The visit page button "Share summary" is now "Share" (Bangla "পাঠান"): with Call, Share and Edit in one row the longer text ran past the button. New: tapping Share first asks "Include your medicines?" (With my medicines, Without medicines, Cancel), because the medicines in the app belong to the phone's owner and the visit may be for someone else; with no medicines saved it shares at once. Checked on the emulator (dialog shown). Family profiles would make this question unnecessary. What it sends otherwise: the visit summary text (doctor, time, place, symptoms, questions with answers, current medicines, notes) through the system share sheet.

## 2026-11-29 (APK folder rule, latest build)

Only the latest APK is kept in `apk/` (owner's rule): builds 1 and 2 were removed from the working tree (they remain in git history). An older APK is kept only when the app version changes. New `medicare-latest.apk`: **39,683,732 bytes**, version 0.1.0 (versionCode 1), no `INTERNET` permission, includes the plain Today card text and the tick-the-noted-symptoms form. Not yet installed on a phone.

## 2026-11-29 (plain Today banner, branch `fix/today-banner-text`)

The Today progress card no longer shows an encouraging line ("Keep going, you are doing great"). It says only facts: the next dose, "2 of 3 taken", or "All done for today". The `today.keepGoing` strings were removed from English and Bangla. Rule for later copy: state facts, no praise or advice that could be read as medical guidance.

## 2026-11-29 (build 3 APK)

Release APK with the "tick the noted symptoms" change, built from `main` in the short-path copy (4m50s, incremental): **39,683,868 bytes**, version still 0.1.0 (versionCode 1), no `INTERNET` permission. `apk/medicare-latest.apk` is build 3; build 2 kept as `apk/medicare-0.1.0-build2.apk`. Not yet installed on a phone.

## 2026-11-29 (noted symptoms are picked, not added automatically, branch `feat/pick-noted-symptoms`)

Reported by the owner: symptoms noted for oneself went into a visit booked for their mother, because the new-visit form added every noted symptom by default. Now the form lists each noted symptom as a chip, **nothing ticked**; only the ticked ones move onto the new visit, the rest stay in "Symptoms I am watching". "Select all" and "Clear" are there for long lists. Checked on the emulator (list, tick). The "Add my noted symptoms" action on an existing visit is unchanged (it is a deliberate tap). Who the visit is for is a separate question; see the family profiles item in `doc/backlog.md`.

## 2026-11-29 (build 2 APK)

After merging `feat/appointments` into `main`, built the release APK (`assembleRelease`, 10m40s): **39,683,240 bytes (about 38 MB)**, 3 MB more than build 1 (SVG icons, the new screens). arm64-v8a and armeabi-v7a, app version still 0.1.0 (versionCode 1), no `INTERNET` permission (checked with `aapt2 dump permissions`). Saved as `apk/medicare-latest.apk`; the previous file is kept as `apk/medicare-0.1.0-build1.apk`; `apk/VERSION.md` lists both with SHA-256. Not installed on a phone or the emulator yet.

**Build note (Windows).** `react-native-svg` adds a native codegen target whose object paths pass 260 characters under `C:NiftyCodersselfmedicare`, so ninja failed ("mkdir ... No such file or directory"). `subst` did not help (expo autolinking failed on the drive). Fix used: copy the project to a short real path (`C:m`, without `.git`, `android/build`, `android/app/.cxx`) and run `gradlew assembleRelease` there.

## 2026-11-29 (how things are deleted)

**Two ways to delete, by kind of item.** Short list rows (symptoms, questions) are deleted by swiping left or right with no question and an Undo bar for six seconds. Whole records (medicines, visits) are deleted only with the trash icon, which asks first ("Delete this visit?", Cancel or Delete), then deletes. The visit cards in the list no longer swipe; the trash is on the card and on the visit page. An earlier change that put a confirmation dialog on every swipe was undone, and the unused `confirm` and `backdropRadius` options were removed from `SwipeToDismiss`.

## 2026-11-29 (Direction B redesign, visit address, static band, branch `feat/appointments`)

**New look, "Direction B (Care)".** Neutral green-tinted surfaces, blue accent, bigger radii, hairline borders, a floating pill tab bar, SVG line icons (`react-native-svg` 15.16.0, MIT; size delta not measured yet). Today: a hero card with a small progress ring and the next dose, a day strip, dose rows as a checklist (time pill, name, Skip link, round check). The collapsing band, `HeaderBand`, `VisitHero` and the Visits summary box were removed.

**Fixed header band.** Each main tab starts with a band in the logo blue (`#1570EF`, deep blue in dark mode) that stays put while the content scrolls. Avatar on the left (opens Profile, on every tab). Today shows the date over "Good morning, <first name>"; the other tabs show their title. Content has a gap under the band; the selected day in the strip is now a soft cell and the status dot keeps its color (green, amber, red). New palette roles `band`, `onBand`, `onBandMuted`, `bandAvatar` (contrast tested).

**Visits.** Hospital name plus a smaller address line (new `address` column, migration 0003, optional in the backup file). Call button only when a phone number is saved. The visit page has one row "Follow-up | Cancel visit" instead of three stacked buttons, and a trash icon (with confirmation) beside the doctor. In the Visits list a visit can be deleted by swiping the card or tapping its trash icon, with "Removed … Undo" for six seconds. Label "Book a follow-up" shortened to "Follow-up".

**Checked on the emulator:** band on Today and Visits, swipe and trash delete with Undo row, one-line buttons, trash on the visit page. **Not checked:** Medicines and History under the band, dark theme, hospital and address on the visit page, Bangla, TalkBack, real phones, release APK size with `react-native-svg`.

## 2026-11-29 (backlog)

**Medicine ordering added to the backlog** (`doc/backlog.md`, Feature 4). Three tiers: (1) order list from low-stock medicines, shared through the share sheet, call or SMS to a saved pharmacy, offline; (2) link out to online pharmacies, needs an ADR; (3) in-app checkout, out of scope. Includes regulation and privacy rules (not a pharmacy, no substitution or price advice) and a draft data model. No code changed.

## 2026-11-29 (new look, branch `feat/appointments`)

**Welcome, name and Profile.** On the first launch a welcome screen asks only for a name ("What should we call you?"), with a Skip. No account, no password; the name is stored on the phone (`profile_name` setting, also in the backup file) and used to greet the person. The gear icon is gone: the round avatar with the initials opens **Profile**, which holds the name (editable) and every former setting (Backup & restore, Language, Theme, Reminders, About). Existing installs see the welcome once.

**Header band on all four tabs** (inspired by a banking-app template, kept in Medicare's blue). Each tab starts with a colored band: avatar and "Good morning, <name>", a tag on the right (today's date, or the tab name), and the one number that matters, large: Today "3 of 7 taken" with a progress bar (turns green when all are taken), Medicines the count and how many are ongoing, on a course or finished, Visits the number of upcoming visits and the next one, History the adherence percentage with taken count and streak (the three stat cards were folded into it). The empty states no longer repeat what the band already says.

**Slimmer band.** The header band was taking about a third of the screen; it is now about a fifth: smaller key number (24 instead of 30), name and greeting, avatar picture and date pill, a thinner progress bar (6dp), tighter spacing and a smaller corner radius. The avatar button keeps its 48dp touch area.

**Collapsing band.** The band is pinned above each tab's list and shrinks while the list scrolls: the line and the progress bar fade away and the number gets smaller (24 to 18sp), leaving a slim bar with the avatar, the name and the number; it expands again at the top. Driven by the list's scroll position (`useCollapsingHeader`, JS animation, no new library). Long lists such as symptoms or History keep more room for content.

**Keyboard fix for Android 15 and newer.** With edge-to-edge windows the keyboard no longer shrinks the screen, so a field near the bottom (the welcome name field, form fields) could be hidden behind it. `useKeyboardOverlap` measures how much of the screen the keyboard covers and adds that as bottom padding (nothing is added where the system already resizes, on older Android). Applied to every screen in the navigator and to the welcome screen. Not seen before because older versions resize the window.

## 2026-11-29 (doctor visits, branch `feat/appointments`)

**Doctor visits.** New Visits tab. A visit has doctor or clinic, specialty, reason, place, phone (tap to call), date and time, notes and reminders (at the time, 1 h, 3 h, 1 day, 2 days before; default 1 day and 1 hour). On each visit: **symptoms** as bullets in one card (text, mild/moderate/severe, how long; typed or pasted as a list, "Headache - 3 days" is read as 3 days), **questions** to ask (tick when asked, write the answer), **notes after the visit**, a **share summary** (symptoms, questions, answers and the current medicines, through the system share sheet) and **book a follow-up** (copies doctor details, symptoms and unasked questions). "Next visit" card on Today for a visit within 7 days.

**Symptoms without a visit.** "Symptoms I am watching" card at the top of the Visits tab: write down what you notice before deciding to see a doctor. When a visit is created the noted symptoms can be added to it (on by default), or later with "Add my noted symptoms". They are not deleted with a visit.

**Design pass on the visit screens.** Visit detail now opens with a hero (blue upcoming, green done, amber not marked, gray cancelled) showing the time large, the doctor, a word pill ("Tomorrow", "Done") and the quick actions Call, Share summary and Edit; "Mark as done" and "Cancel visit" sit right under it, and Delete moved to the bottom as a quiet text button. Symptoms are rows with a colored edge (blue, amber, red) and "Moderate · 3 days" under the text instead of badge pills. The add-symptom form is shorter: a segmented control for how strong (dot, word and color, never color alone), one scrolling row of quick durations plus "Other" for any number of days. The new-visit form shows doctor, when and reminders first; specialty, reason, place, phone and notes sit behind "More details" (open by default when editing a visit that has them). Questions rows are flat with dividers like the symptoms.

**Today, History and missed visits.** Today lists the visits for today and tomorrow (all of them, each with "Visit today" or "Visit tomorrow", and the specialty in brackets after the name when there is one). A visit becomes **Missed** when its date has passed without being marked done or cancelled (the date counts, not the time, so a visit today can still be marked done in the evening). History lists done, missed and cancelled visits under the selected day, and a missed visit colors an otherwise empty calendar day red.

**Long lists.** Symptoms: one row each (colored edge, the symptom, strength and duration on the right), strongest first, the first six shown and "Show all (N)" for the rest, a count next to the title, thin dividers between rows. Questions: a one-line checklist (box, text, answer under it when written; tap to write the answer). Both lists delete by swiping a row left or right, with "Removed … Undo" for six seconds before the delete is final (also final when the screen closes). Shared by `useDeferredDelete` and `UndoRow`.

**Under the hood.** Migration `0002` (3 tables). Days are computed from a stored start date, so "Today" becomes "7 days" a week later; for a finished visit they stop at the visit date. Reminders: one notification per lead time on channel `appointments`, planned by a pure function and synced in the same pass as doses; the visit's `updatedAt` is in the payload so edits replace stale text; tapping a reminder opens the visit. Backup format **v2** adds visits, symptoms and questions (v1 files still import; golden v1 and v2 files). ADR-0006. 229 tests (was 174).

**Verified on the emulator (Android 17, debug build):** add visit, reminders scheduled (both alarms present, channel at high importance), symptoms single and pasted, questions with answer, share sheet text, Visits list, Today card, noted symptoms attached to a new visit, tap-to-call opens the dialer. **Not verified:** a reminder actually firing and its tap opening the visit, app killed or after reboot, Bangla screens on the device, TalkBack, any real phone.

## 2026-11-29

**Backlog doc added.** `doc/backlog.md` lists upcoming features in order and specs the doctor directory: bundled offline dataset of doctors from the top 10 Bangladesh hospitals, search by division, disease/specialty and hospital, chamber schedule and booking info, "save as appointment" link to the appointments feature, research checklist, non-goals (no live availability, no ratings, no network) and open questions. No code changed. Owner then decided the doctor directory is online and real-time with no doctor data stored on the phone (only a few-minute in-memory cache). Spec rewritten: per-hospital adapters that call public hospital sources directly (no own server, zero cost), fixture-tested parsers, memory cache with TTL and cap, privacy statement, Settings off switch, research checklist for live sources. An ADR is required before code because it reverses the no-network rule.

## 2026-11-28 (night)

**Edit, calendar picker, settings, Bangla, standard colors.** Edit screen (`EditMedicineScreen` + shared `MedicineForm`): changes apply from now on, upcoming pending doses are replaced, history untouched (`updateMedication`). Calendar date picker (`MonthCalendar`, shared with History) for start and end dates. Settings screen (gear icon on each tab): theme (system, light, dark) and language (system, English, Bangla) as dropdowns with radio options, saved in SQLite, applied live. Full Bangla translation (`bn.ts`, typed against the English file); dates formatted from own month/weekday names with Bengali digits because the phone JS engine lacks Bangla Intl data; components use `useT()` so they re-render on language change. History: filter chips (All, Taken, Skipped, Missed with counts) for the selected calendar day; Today shows finished doses as compact rows. Palette moved to `palette.ts` with documented roles; primary darkened to #1366E3 and three medicine colors replaced to pass WCAG; contrast tests added; no hex colors left in screens. Time stepper made narrower (fits 360dp). 103 tests.

## 2026-11-28 (evening)

**Redesign, history and new logo.** Dose history: pure adherence logic in `src/domain/adherence.ts` (summaries, adherence %, day status, streak, grouping; 16 tests), automatic `missed` marking 2 h after a dose time and 14-day window refill on app start and foreground (`features/doses/service.ts`, `maintenance.ts`), migration `0001` adds color/form snapshots to `dose_events`. New History tab (month calendar with per-day status, 30-day adherence, streak, taken count, tap a day for its doses). Today screen redesigned: greeting, 14-day day strip with status dots (view past/future days), progress card, doses grouped by Morning/Afternoon/Evening/Night, floating add button, colored pill icons, Taken/Skip/Undo with taken-at time. Medicines list and add form redesigned (color picker, form chips, stepper time picker without a native library, start and duration chips). Design system: `theme.ts` tokens, `ui.tsx`, View-drawn icons (no icon library). New logo: two overlapping peaks drawn as pill-shaped strokes forming an M, generated by `scripts/generate-icons.js` (no dependencies); Expo template images removed. Released APK built once for measurement: 23.3 MB, over the 10 MB budget; not acted on yet by request.

## 2026-11-28

**Router replaced, first successful emulator build.** Replaced Expo Router with `src/navigation` (ADR-0002) plus Kotlin `modules/window-insets`; JS bundle 3.7 MB to 2.7 MB; native build now passes (5m16s) because no React Native C++ codegen libraries remain. Added slide + fade screen transitions using core `Animated` (native driver, honors reduce-motion). Found that blocking INTERNET through `android.blockedPermissions` also stripped the debug build, so the app could not reach Metro ("Unable to load script"). Moved the block to a release-only manifest overlay (`plugins/release-no-internet.js`); `check:manifest` now also inspects the release APK with aapt2.

## 2026-11-27

**Size and speed constraint added (APK under 10 MB, no unused libraries).** Removed unused deps: zustand, react-i18next, expo-image, expo-font, expo-system-ui, date-fns (and the `userInterfaceStyle` setting that needed expo-system-ui). Added `plugins/release-size.js` (arm64-v8a only, R8 minify, resource shrinking; verified in generated gradle.properties), `scripts/check-size.js` (`npm run check:size`), CLAUDE.md section 1.2. Measured: Hermes JS bundle is 3.7 MB; APK size not yet measured because no native build has succeeded (see path-limit entry). Estimate for a Hermes + new-architecture arm64 release APK: roughly 9-13 MB, so the 10 MB budget is at risk with expo-router; dropping the router is the main remaining lever.

**Zero-cost / open-source-only constraint added.** Audited all 984 unique installed packages: permissive or weak-copyleft only. Rejected Notifee (archived April 2026); notification library is now an open decision. Dropped EAS Build in favor of local Gradle builds. Added `scripts/check-licenses.js` (`npm run check:licenses`, also in CI), `doc/dependencies.md`, CLAUDE.md section 1.1 and a dependency gate in the working agreements. Corrected earlier claim: TillPay builds fine because its Android apps are native Kotlin (no React Native C++ build), not because its path is shorter.

**Run attempt on emulator:** Android 17 AVD booted; Gradle debug build ran 6m37s and failed at `:app:buildCMakeDebug` (ninja, path over 260 chars under the project folder). Package ID set to `com.space4.medicare` (digits cannot start an Android ID segment). doc/running.md added.

**Path-limit investigation:** removed unused gesture-handler/reanimated/worklets from package.json (npm re-installs them as expo-router peers) and added `react-native.config.js` to keep them out of the Android native build. Build then failed on `react-native-safe-area-context`, a required library. Measured: the object path `safeareacontext_autolinked_build/.../C_/<project path>/node_modules/.../ComponentDescriptors.cpp.o` is 262 chars relative to the CMake build dir, so it exceeds 260 even with a zero-length build dir. The project path is mirrored into it (`C_/<project path>/`). Needs long-path support honoured by the NDK ninja, or a shorter project path.

**Project start: Phase 0 and first slice of Phase 1.**

- Decided: fully offline, SQLite on device, no backend/accounts/sync/analytics (CLAUDE.md rewritten accordingly).
- Switched from pnpm to npm (pnpm not installed; single app needs no workspaces). Docs folder is `doc/` (singular).
- Scaffolded Expo SDK 58 app (Expo Router, `src/` layout, TypeScript strict + `noUncheckedIndexedAccess`).
- Android policy in `app.json`: `INTERNET` blocked, `allowBackup=false`; `scripts/check-manifest.js`.
- Domain layer (`src/domain`): civil-date math, `expandOccurrences`, UUIDv7, timezone helpers. 21 unit tests incl. DST gap/overlap.
- Data layer: Drizzle schema (medications, schedules, dose_events, settings, notif_state), migration 0000, client with WAL + foreign keys, startup migration hook. Babel inline-import + Metro `sql` extension for migrations.
- Features: medication create/list/delete, idempotent 14-day dose materialization, dose status updates.
- UI: Today, Medicines, Add-medicine screens; themed accessible components (48dp targets), English strings in `src/locales`.
- TS 6 note: `types` no longer auto-includes `@types/*`; tsconfig sets `"types": ["jest", "node"]`.
- Verified: `tsc`, `expo lint`, `jest` (21 pass), `expo export --platform android`. **Not verified:** running on a device/emulator.

## 2026-11-28 (late)

- Fix: deleting a medicine left its pending/snoozed dose rows, so they still showed on Today/History. `deleteMedication` now removes open doses in the same transaction; taken/skipped/missed stay as history. `ensureDoseWindows` also purges orphaned open doses left by the old behaviour.

## 2026-11-28 (Phase 2 start)

- ADR-0003: reminders use `expo-notifications` + `expo-task-manager` (owner's choice; Firebase Messaging comes bundled, neutralized by the release manifest overlay).
- New `src/domain/reminders.ts` (`planReminders`, `diffReminders`) with tests: earliest 60 triggers within 7 days, snoozed doses ring at `snoozedUntil`, idempotent diff.
- New `src/notifications/`: channel + action category, scheduler (serialized, force rebuild on language change), permissions, live-query driven `useReminderSync`, `useReminderStatus`, headless background task for Taken/Snooze/Skip.
- `applyDoseAction` and `listOpenDoses` in the doses service; snooze is 10 minutes.
- UI: `ReminderBanner` on Today (only when something is wrong) and in Settings (always); permission requested after saving a medicine. en + bn strings.
- `app.json`: expo-notifications plugin, `SCHEDULE_EXACT_ALARM`. `android/` regenerated by prebuild.
- Emulator verification (Android 17): permission dialog, exact-alarm banner, reminder fires at the exact minute with Taken / Snooze 10 min / Skip, Snooze with the app process killed dismisses the notification and schedules the next alarm at +10 min.
- Fix found on device: the headless task receives the notification content with `dataString` (JSON string) instead of `data`; `actions.ts` now reads both. Without it killed-app button taps were silently ignored.
- Reminders scheduled before the exact-alarm permission changed are rescheduled (the permission state is stored in the notification data and compared on each sync).
- `rebuildDosesOnTimeZoneChange`: dose rows are absolute instants, so a time-zone change drops future pending doses and recreates them at the same local times.

## 2026-11-28 (reminder lead time)

- New setting "Remind me": at dose time, or 5 / 10 / 15 / 30 / 60 min before (global, stored as `reminder_lead_minutes`). `planReminders` takes `leadMs`; if the lead moment already passed but the dose has not, it rings at dose time. Snoozed doses are not shifted. Notification text still shows the dose time. Changing it force-rebuilds the OS alarms. 3 new domain tests. Not yet verified on the emulator.

## 2026-11-28 (course length bug)

- **Bug:** a medicine added "for 3 days" kept showing every day. The data layer was correct (new tests prove a 3-day course produces exactly 3 days of doses, also after the app refills the window later and after editing an ongoing medicine into a course). The form was at fault: it offered only 7, 14 and 30 days, and "Pick a date" silently set the end date to 30 days ahead and opened the calendar on the wrong month, so anyone who did not pick a date ended up with a 30-day course.
- **Fix:** duration choices are now Ongoing, 3, 5, 7, 14 and 30 days plus "Pick end date", and a "Number of days" box appears so any length (1 to 365) can be typed. "Pick end date" opens on the start month and never guesses: saving without a chosen date asks for one. "Ends on" always shows the real last day. New pure helper `parseDurationDays` in `src/domain/course.ts`.
- Same kind of silent guess removed from "Every N days": an empty box used to become 1 (every day) without a word; it now asks for a number from 1 to 365. An empty dose amount gets a readable message.
- Medicine cards show "Until <date>" for courses with an end date, and "Course finished" in amber once it has passed.
- New tests: `date-range.test.ts` (real SQLite, 4 cases) and `course.test.ts`.

## 2026-11-28 (install failure on Android 13, license, repository)

- **"App not installed as app isn't compatible with your phone"** on an Android 13 phone. Cause: the APK held `arm64-v8a` code only, and the phone runs a 32-bit Android build. Release builds now include `armeabi-v7a` too (universal APK). ADR-0005. `minSdkVersion` is 24 (Android 7.0), so all current Android versions are in range.
- History stat cards: "Last 30 days" no longer truncated, Taken count is green (was amber), Streak is neutral.
- Project published at github.com/5pace4/medicare: PolyForm Noncommercial 1.0.0 (`LICENSE`), `README.md` with screenshots (`doc/screenshots/`), `CONTRIBUTING.md`, latest APK in `apk/`.
- Replace-restore (with confirmation) and a larger sample dataset were exercised on the emulator while preparing the screenshots.

## 2026-11-28 (fixes from the first real-device test)

- **Tab bar cut off at the bottom** on a real phone. Cause: the native insets were read once at startup, before the window was attached, so the bottom (gesture/navigation bar) inset stayed 0. The native module now reports `ready`; `src/lib/insets.ts` is a shared store that keeps asking until ready and re-reads on foreground and on window size changes. The tab bar also keeps at least 8dp of bottom padding. Needs the new native build (Kotlin changed).
- **Time picker**: minutes step by 1 (was 5), holding a button repeats, and the hour and minute boxes can be typed into (values capped at 23 and 59). New pure helpers `parseTimePart` and `joinTime` with tests.
- **Banners can be swiped away** (left or right): the reminder warning and the backup reminder on Today (`SwipeToDismiss`, PanResponder + Animated, plus a "Dismiss" accessibility action). The dismissal time is stored in SQLite; the reminder warning returns after 24 hours, the backup reminder after 7 days. The Settings page and the warning dots still show the real status.
- **Time picker overflowed on narrow phones** (the hour and minute boxes stuck out of the card) after they were made typeable. The boxes now share the leftover width (`flex: 1`, 36 to 64dp) with tighter gaps; checked on the 360dp emulator.
- **Gap after swiping a banner away**: the dismissal was never saved, because a Drizzle query only runs when awaited and `dismiss` did not await it. It now awaits the write, and the card also removes itself as soon as the swipe finishes, so the content below moves up at once. Checked on the emulator, including after a restart.
- Release overlay now also removes `SYSTEM_ALERT_WINDOW` and `READ/WRITE_EXTERNAL_STORAGE`; `check:manifest` fails if they come back.

- Build 2 APK (22.97 MB) replaces the first one. No `INTERNET`, `SYSTEM_ALERT_WINDOW` or storage permissions. Still listed: launcher badge permissions from `expo-notifications` (Samsung, HTC, Sony, Huawei, Oppo badge counts), `ACCESS_NETWORK_STATE` and a Play install-referrer permission; none grant network access.

## 2026-11-28 (first release APK)

- `assembleRelease` (arm64-v8a, R8, resource shrinking) built in 6m51s: **22.96 MB**, over the 10 MB budget (size work deferred by the owner). Saved as the first test APK, SHA-256 `f5b263e1...694aa0`.
- `npm run check:manifest`: no `INTERNET` in the release APK (aapt2). The APK still lists `SYSTEM_ALERT_WINDOW` (React Native template) and `READ/WRITE_EXTERNAL_STORAGE` up to API 32 (expo-file-system); neither is needed. To strip in the release overlay in the next build.
- Signed with the Expo template's debug keystore (no release keystore yet; Phase 4). Updating an installed copy works only with APKs signed by the same key, so a later properly signed build will need an uninstall first.
- Not run on the emulator (x86_64, arm64-only APK) and not yet on a real phone.

## 2026-11-28 (Today order, Medicines FAB)

- Today lists upcoming doses first, grouped by time of day (Morning 05:00-11:59, Noon 12:00-16:59, Evening 17:00-20:59, Night 21:00-04:59, span shown on each header). Missed doses follow in a highlighted section (red border and tint, red header with count), then Completed (taken and skipped). The English label for the afternoon group is now "Noon".
- Medicines: the Add button in the header is replaced by the same round + button as Today, in the same place (hidden while the list is empty; the empty state has its own button).
- Palette test also covers text on `dangerSoft` (missed card).

## 2026-11-28 (UI refresh)

- Settings is now a list: Backup & restore, Language, Theme, Reminders, About. Each opens its own page (`OptionList` for choices, reminder status + lead time + snooze info, About with privacy note and medical disclaimer). Rows show the current value and a warning dot when something needs attention. `DropdownRadio` removed.
- New shared pieces: raised cards (`useRaised`, `shadow` palette role), `IconTile`, `SectionTitle`, `ListRow`, `RowGroup`, `OptionList`, new view-drawn icons (chevron, bell, backup, globe, theme, info, trash). Header back button is a circular chevron.
- Today: hero progress card; tablet icon redrawn (it used to look like a no-entry sign). Medicines: tappable cards with time chips and a trash button. Add/edit form: sticky Save bar with errors shown next to it. Tab bar: rounded and raised.
- Palette test also checks `onPrimary` on `success` (hero card).

## 2026-11-28 (Phase 3: backup and restore)

- ADR-0004. New deps: `expo-file-system`, `expo-sharing`, `@noble/ciphers`, `@noble/hashes` (all MIT). `expo-document-picker` was added then removed: `expo-file-system` has its own picker.
- Domain: `backup.ts`, `backup-crypto.ts`, `backup-open.ts` with 34 tests incl. a golden v1 file, tamper and wrong-passphrase cases, hostile KDF parameters. Jest `transformIgnorePatterns` now transforms `@noble` (ESM).
- Feature `src/features/backup`: build, preview, apply (replace or merge, one transaction), share-sheet export, file picker import, `useLastBackupAt`.
- UI: `BackupScreen`, Settings link and status, `BackupNudge` on Today (no backup or older than 30 days). en + bn strings.
- Test harness `src/db/testing/test-db.ts` (real SQLite via `node:sqlite`): 13 backup service tests and 5 repository tests (deleteMedication, applyDoseAction, markOverdueMissed). Closes the "no DB tests" gap.
- Emulator: export share sheet, file picker, encrypted unlock (wrong + right passphrase), merge restore verified. Pure-JS scrypt was ~35 s on the debug emulator: flagged as a risk, needs a release/real-device measurement. en count strings reworded to avoid "1 medicines".
