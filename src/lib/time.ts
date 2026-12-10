import { getCalendars } from 'expo-localization';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { instantToLocalDate } from '@/domain/time';
import type { LocalDate } from '@/domain/types';

import { useRefreshStamp, useRefreshTick } from './refresh';

export function getDeviceTimeZone(): string {
  return getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function todayLocal(timeZone: string = getDeviceTimeZone()): LocalDate {
  return instantToLocalDate(Date.now(), timeZone);
}

/** Today's local date; refreshes when the app returns to the foreground (e.g. after midnight). */
export function useTodayLocal(): LocalDate {
  const [today, setToday] = useState(() => todayLocal());
  const tick = useRefreshTick();
  const [seen, setSeen] = useState(tick);
  if (seen !== tick) {
    setSeen(tick);
    setToday(todayLocal());
  }
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(todayLocal());
    });
    return () => sub.remove();
  }, []);
  return today;
}

/** Current time (epoch ms), refreshed every minute and when the app returns to the foreground. */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  const refreshedAt = useRefreshStamp();
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now());
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [intervalMs]);
  // A pull-to-refresh moves the clock forward at once instead of waiting for the next minute.
  return Math.max(now, refreshedAt);
}
