import { ALARM_CHANNEL_ID, APPOINTMENT_CHANNEL_ID, CHANNEL_ID, reminderChannelId } from '../config';

describe('reminderChannelId', () => {
  it('keeps the normal channels when alarms are off', () => {
    expect(reminderChannelId('dose', false)).toBe(CHANNEL_ID);
    expect(reminderChannelId('visit', false)).toBe(APPOINTMENT_CHANNEL_ID);
  });

  it('sends every kind of reminder to the alarm channel when alarms are on', () => {
    expect(reminderChannelId('dose', true)).toBe(ALARM_CHANNEL_ID);
    expect(reminderChannelId('visit', true)).toBe(ALARM_CHANNEL_ID);
  });

  it('uses a channel that differs from the normal ones (Android cannot change a channel later)', () => {
    expect(new Set([CHANNEL_ID, APPOINTMENT_CHANNEL_ID, ALARM_CHANNEL_ID]).size).toBe(3);
  });
});
