import {
  ALARM_CHANNEL_ID,
  APPOINTMENT_CHANNEL_ID,
  CATEGORY_ID,
  CHANNEL_ID,
  reminderCategoryId,
  reminderChannelId,
  TASK_CATEGORY_ID,
  TASK_CHANNEL_ID,
} from '../config';

describe('reminderChannelId', () => {
  it('keeps the normal channels when alarms are off', () => {
    expect(reminderChannelId('dose', false)).toBe(CHANNEL_ID);
    expect(reminderChannelId('visit', false)).toBe(APPOINTMENT_CHANNEL_ID);
  });

  it('gives tasks their own channel, so sound and importance can differ from medicine', () => {
    expect(reminderChannelId('task', false)).toBe(TASK_CHANNEL_ID);
    expect(TASK_CHANNEL_ID).not.toBe(CHANNEL_ID);
  });

  it('sends every kind of reminder to the alarm channel when alarms are on', () => {
    expect(reminderChannelId('dose', true)).toBe(ALARM_CHANNEL_ID);
    expect(reminderChannelId('visit', true)).toBe(ALARM_CHANNEL_ID);
    expect(reminderChannelId('task', true)).toBe(ALARM_CHANNEL_ID);
  });

  it('uses a channel that differs from the normal ones (Android cannot change a channel later)', () => {
    expect(
      new Set([CHANNEL_ID, APPOINTMENT_CHANNEL_ID, ALARM_CHANNEL_ID, TASK_CHANNEL_ID]).size,
    ).toBe(4);
  });
});

describe('reminderCategoryId', () => {
  it('gives a task its own buttons ("Done" instead of "Taken")', () => {
    expect(reminderCategoryId('task')).toBe(TASK_CATEGORY_ID);
    expect(reminderCategoryId('medicine')).toBe(CATEGORY_ID);
    expect(TASK_CATEGORY_ID).not.toBe(CATEGORY_ID);
  });
});
