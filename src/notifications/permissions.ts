import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

export interface ReminderStatus {
  /** POST_NOTIFICATIONS (Android 13+) granted. */
  notifications: boolean;
  /** False after the user permanently denied; only system settings can fix it. */
  canAskAgain: boolean;
  /** SCHEDULE_EXACT_ALARM granted; without it reminders can arrive minutes late. */
  exactAlarm: boolean;
}

export async function getReminderStatus(): Promise<ReminderStatus> {
  const [n, exact] = await Promise.all([
    Notifications.getPermissionsAsync(),
    Platform.OS === 'android'
      ? Notifications.getExactAlarmPermissionsAsync()
      : Promise.resolve({ granted: true }),
  ]);
  return { notifications: n.granted, canAskAgain: n.canAskAgain, exactAlarm: exact.granted };
}

/** Ask in context (after the first medicine is saved), never on cold start. */
export async function requestNotificationPermission(): Promise<boolean> {
  const result = await Notifications.requestPermissionsAsync();
  return result.granted;
}

/** Opens the system "Alarms & reminders" page; resolves when the user comes back. */
export async function requestExactAlarmPermission(): Promise<void> {
  await Notifications.requestExactAlarmPermissionsAsync();
}

export function openAppSettings(): Promise<void> {
  return Linking.openSettings();
}
