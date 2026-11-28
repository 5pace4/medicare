# ADR-0003: Reminders with expo-notifications

Status: accepted · Date: 2026-11-28 · Closes open decision #1

## Context

Reminders are the product's core promise and must work with the app killed, with no server. Candidates: `expo-notifications`, `react-native-notify-kit` (Notifee fork), or a small custom Kotlin module. Notifee itself is archived and excluded.

Findings from inspecting `expo-notifications` 58.1.10 (MIT, released Nov 2025):

- Local scheduling by exact date, with `delivery: 'alarmClock'` (`setAlarmClock`, never deferred by OEM battery policies) and automatic fallback to inexact when `SCHEDULE_EXACT_ALARM` is missing.
- Notification channels, categories with action buttons, `getExactAlarmPermissionsAsync` / `requestExactAlarmPermissionsAsync`.
- Boot, package-replaced and quick-boot receivers re-register scheduled notifications natively.
- On Android, `Notifications.registerTaskAsync` (via `expo-task-manager`) runs JS in response to an action-button tap even when the app is killed.
- Its Android build always depends on `com.google.firebase:firebase-messaging` (push). We never register for push, but the code and its manifest entries are present.

## Decision

- Use `expo-notifications` + `expo-task-manager` (both Expo-maintained, MIT). The owner chose this over a custom module for speed and maintenance.
- Delivery is `alarmClock`; channel `dose_reminders` is created at HIGH importance from the first release (importance cannot be raised later).
- Reminder identifier == dose id, so syncing is idempotent. A pure planner (`src/domain/reminders.ts`) picks the earliest 60 triggers within 7 days; `src/notifications/scheduler.ts` diffs that plan against the OS list and applies the difference. Calls are serialized.
- Action buttons use `opensAppToForeground: false` and write SQLite from the live listener or the headless task through the same repository function (`applyDoseAction`, idempotent because both may fire).
- Release manifest overlay removes `INTERNET` and `com.google.android.c2dm.permission.RECEIVE`. Firebase's classes stay in the APK but can neither connect nor receive.

## Consequences

- No custom native code to maintain; Expo upgrades carry the notification fixes.
- APK is larger than a custom module by the Firebase libraries (size gate deferred by the owner; revisit with R8 results and consider the custom module if size becomes the priority).
- The "no network" promise relies on the missing `INTERNET` permission rather than the absence of network code. `check:manifest` must keep verifying it on the release APK.
- Snooze/taken from a killed app depends on the headless task starting; it must be verified on real devices (Xiaomi/Oppo/Samsung), not only the emulator.
