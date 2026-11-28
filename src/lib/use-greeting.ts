import { periodOfHour } from '@/domain/adherence';
import { firstName } from '@/domain/profile';
import { instantToLocalTime } from '@/domain/time';

import { useT } from './i18n';
import { usePreferences } from './preferences';
import { getDeviceTimeZone, useNow } from './time';

/**
 * "Good morning" for the hour of day, and the person's name and first name (empty when they gave
 * none).
 */
export function useGreeting(): { greeting: string; name: string; first: string } {
  const t = useT();
  const now = useNow();
  const { profileName } = usePreferences();
  const hour = Number(instantToLocalTime(now, getDeviceTimeZone()).slice(0, 2));
  const name = profileName ?? '';
  return { greeting: t(`greeting.${periodOfHour(hour)}`), name, first: firstName(name) };
}
