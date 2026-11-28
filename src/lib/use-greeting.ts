import { periodOfHour } from '@/domain/adherence';
import { instantToLocalTime } from '@/domain/time';

import { useT } from './i18n';
import { usePreferences } from './preferences';
import { getDeviceTimeZone, useNow } from './time';

/** "Good morning" for the hour of day, and the person's name (empty when they gave none). */
export function useGreeting(): { greeting: string; name: string } {
  const t = useT();
  const now = useNow();
  const { profileName } = usePreferences();
  const hour = Number(instantToLocalTime(now, getDeviceTimeZone()).slice(0, 2));
  return { greeting: t(`greeting.${periodOfHour(hour)}`), name: profileName ?? '' };
}
