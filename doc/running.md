# Running Medicare locally (Android)

The app uses native modules, so it runs as an **Expo development build**, not Expo Go.
First build takes several minutes (Gradle downloads); later builds are fast.

## 1. Prerequisites

| Tool                    | Notes                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| Node.js                 | LTS (22) recommended. CI uses 22.                                                               |
| Android Studio          | Installs the SDK, emulator and a bundled JDK.                                                   |
| Android SDK             | Platform + build-tools installed through Android Studio → SDK Manager. Licenses accepted.       |
| Emulator (AVD) or phone | Create one in Android Studio → Device Manager. Phone: enable Developer options + USB debugging. |

Path facts for this machine:

- SDK: `%LOCALAPPDATA%\Android\Sdk`
- JDK (Android Studio JBR): `C:\Program Files\Android\Android Studio\jbr`
- AVD name: `Small_Phone`

## 2. One-time shell setup (PowerShell)

Set these in every new terminal, or add them permanently as Windows user environment variables.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:JAVA_HOME    = "C:\Program Files\Android\Android Studio\jbr"
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator;$env:Path"
```

Verify: `adb version` and `java -version` both work.

## 3. Install dependencies

```powershell
cd <path-to-your-medicare-folder>
npm install
```

## 4. Start an emulator

```powershell
emulator -list-avds              # shows e.g. Small_Phone
emulator -avd Small_Phone        # leave this running (or start from Android Studio)
adb devices                      # must list a device in state "device"
```

Physical phone instead: connect USB, accept the debugging prompt, check `adb devices`.

## 5. Build and run

```powershell
npm run android
```

This generates the `android/` folder (`expo prebuild`), builds a debug APK with Gradle, installs it on the connected device, and starts the Metro bundler.
`android/` is generated and gitignored; delete it any time and it is recreated.

Day-to-day after the first build:

```powershell
npm start        # Metro dev server; open the installed "Medicare" app on the emulator
```

Rebuild native code (`npm run android`) only after changing `app.json`, adding a native dependency, or editing config plugins. JS/TS changes hot reload.

## 6. Checks before committing

```powershell
npm run lint
npm run typecheck
npm test
npm run check:manifest
```

## 7. Smoke test checklist

1. App opens without an error screen (database migration ran).
2. Medicines tab → **Add medicine** → name `Test`, daily, time a few minutes ahead → Save.
3. Today tab shows that dose as Pending; **Taken** changes status; **Undo** reverts.
4. Medicines tab → **Delete** removes it; Today no longer lists upcoming doses.
5. Toggle airplane mode: everything still works (the app never uses the network).

Notifications are not implemented yet (Phase 2), so no alert will fire at dose time.

## 8. Troubleshooting

| Symptom                                                                                      | Fix                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adb` / `emulator` not found                                                                 | Run the shell setup in section 2.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `ninja: error: mkdir(rnsvg_autolinked_build/...): No such file or directory` (release build) | Same 260-character limit, hit by `react-native-svg`'s codegen. Build from a short-path copy: `robocopy <project> C:\m /MIR /XD <project>\.git <project>\android C:\m\android` (exclude only the top-level android folders **by full path**: a bare `/XD android` also skips every `node_modules\*\android` folder and native modules such as `expo-location` are then missing from the app). Run `npx expo prebuild --platform android --no-install` once in `C:\m`, then `cd C:\m\android && gradlew.bat assembleRelease`. A `subst` drive does not work. |
| `JAVA_HOME is not set` / unsupported Java version                                            | Point `JAVA_HOME` to the Android Studio JBR. If Gradle rejects the Java version, install JDK 17 or 21 and point `JAVA_HOME` to it.                                                                                                                                                                                                                                                                                                                                        |
| `SDK location not found`                                                                     | Set `ANDROID_HOME`, or create `android/local.properties` with `sdk.dir=C\:\\Users\\<you>\\AppData\\Local\\Android\\Sdk`.                                                                                                                                                                                                                                                                                                                                                  |
| Gradle asks to install a missing platform/build-tools                                        | Let it, or install in Android Studio → SDK Manager. Licenses: `sdkmanager --licenses`.                                                                                                                                                                                                                                                                                                                                                                                    |
| No devices found                                                                             | Start the emulator first and wait until `adb devices` shows `device`.                                                                                                                                                                                                                                                                                                                                                                                                     |
| App opens but cannot load the bundle                                                         | Run `npm start` and make sure the emulator is the only device (`adb devices`). Then `adb reverse tcp:8081 tcp:8081`.                                                                                                                                                                                                                                                                                                                                                      |
| `ninja: error: Stat(...): Filename longer than 260 characters` (task `buildCMakeDebug`)      | Windows path limit. Enable long paths (admin PowerShell: `New-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name LongPathsEnabled -Value 1 -PropertyType DWORD -Force`, then restart Windows), delete `android/` and `android/app/.cxx`, rebuild. The Android SDK's CMake 3.22 ships an older ninja that may ignore this setting. If the error persists, move the project to a short path such as `C:\dev\medicare`, which is the reliable fix. |
| Metro cache weirdness                                                                        | `npx expo start --dev-client --clear`                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Stale native project after config change                                                     | Delete `android/`, run `npm run android` again.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Database error screen on launch                                                              | Clear app data: `adb shell pm clear com.space4.medicare`.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Port 8081 in use                                                                             | Stop the other Metro process, or `npx expo start --dev-client --port 8082`.                                                                                                                                                                                                                                                                                                                                                                                               |

Note: the debug build includes the `INTERNET` permission so Metro can connect; the release build also holds it, for the optional workout map only (`plugins/release-permissions.js`, checked by `npm run check:manifest`). If the app shows "Unable to load script", Metro is not reachable: start `npm start`, run `adb reverse tcp:8081 tcp:8081`, and make sure the app was built after the permission fix. The first bundle request takes about 40 s; open the app again after Metro reports it has bundled.

## 9. Release build (later)

```powershell
eas build --profile production --platform android   # AAB for Play, needs EAS account
```

Not set up yet. See CLAUDE.md phase 4.
