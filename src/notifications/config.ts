/** Identifiers shared by the foreground scheduler and the headless action handler. */
export const CHANNEL_ID = 'dose_reminders';
export const APPOINTMENT_CHANNEL_ID = 'appointments';
/** One channel for every reminder that rings as an alarm (doses and visits). */
export const ALARM_CHANNEL_ID = 'alarm_reminders';
/** The bundled alarm tone (res/raw/alarm.wav, added by the expo-notifications plugin). */
export const ALARM_SOUND = 'alarm.wav';
export const CATEGORY_ID = 'dose';
/** Tasks have their own channel and buttons: "Done" instead of "Taken". */
export const TASK_CHANNEL_ID = 'task_reminders';
export const TASK_CATEGORY_ID = 'task';
export const BACKGROUND_TASK = 'dose-notification-action';

export const ACTION_TAKEN = 'taken';
export const ACTION_SNOOZE = 'snooze';
export const ACTION_SKIP = 'skip';

/**
 * The channel a reminder goes to. Android fixes a channel's sound and audio type when it is
 * created, so ringing as an alarm needs its own channel rather than a changed one.
 */
export function reminderChannelId(kind: 'dose' | 'visit' | 'task', asAlarm: boolean): string {
  if (asAlarm) return ALARM_CHANNEL_ID;
  if (kind === 'task') return TASK_CHANNEL_ID;
  return kind === 'dose' ? CHANNEL_ID : APPOINTMENT_CHANNEL_ID;
}

/** The notification buttons for an item: a task is marked done, a medicine taken. */
export function reminderCategoryId(kind: 'medicine' | 'task'): string {
  return kind === 'task' ? TASK_CATEGORY_ID : CATEGORY_ID;
}
