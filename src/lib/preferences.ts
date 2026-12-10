import { useEffect, useState, useSyncExternalStore } from 'react';

import type { Db } from '@/db/client';
import { cleanProfileName } from '@/domain/profile';
import { KEEP_OPTIONS, type KeepWorkouts } from '@/domain/workout-retention';
import { settings } from '@/db/schema';

import i18n, { deviceLanguage } from './i18n';

/**
 * User preferences (theme, language), persisted in the SQLite `settings` table.
 * Tiny external store so any component can subscribe without a state library.
 */

export type ThemePreference = 'system' | 'light' | 'dark';
export type LanguagePreference = 'system' | 'en' | 'bn';

/** Minutes before the dose time that the reminder rings (0 = at dose time). */
export const LEAD_MINUTE_OPTIONS = [0, 5, 10, 15, 30, 60] as const;
export type ReminderLeadMinutes = (typeof LEAD_MINUTE_OPTIONS)[number];

export interface Preferences {
  theme: ThemePreference;
  language: LanguagePreference;
  reminderLeadMinutes: ReminderLeadMinutes;
  /** Reminders ring as an alarm (alarm volume, long tone) instead of a plain notification. */
  reminderAsAlarm: boolean;
  /** Show a map (loaded over the internet) behind the route of finished workouts. Off by default. */
  mapOnWorkouts: boolean;
  /** Also show the map while recording. Off by default. */
  liveMapWhileRecording: boolean;
  /** Where no downloaded country map covers the place, load the map over the internet. */
  mapOnline: boolean;
  /** Count steps during workouts with the phone's step counter. Off until the person turns it on. */
  countSteps: boolean;
  /** How long finished workouts are kept before they are deleted. */
  keepWorkouts: KeepWorkouts;
  /** The person's name on this phone. null until the welcome screen is answered; '' when skipped. */
  profileName: string | null;
}

const THEMES: readonly ThemePreference[] = ['system', 'light', 'dark'];
const LANGUAGES: readonly LanguagePreference[] = ['system', 'en', 'bn'];

let state: Preferences = {
  theme: 'system',
  language: 'system',
  reminderLeadMinutes: 0,
  reminderAsAlarm: false,
  mapOnWorkouts: false,
  liveMapWhileRecording: false,
  mapOnline: false,
  countSteps: false,
  keepWorkouts: 'week',
  profileName: null,
};

export function getPreferences(): Preferences {
  return state;
}
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function applyLanguage() {
  void i18n.changeLanguage(state.language === 'system' ? deviceLanguage() : state.language);
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, () => state);
}

async function save(db: Db, key: string, value: string) {
  await db
    .insert(settings)
    .values({ key, valueJson: value })
    .onConflictDoUpdate({ target: settings.key, set: { valueJson: value } });
}

export async function loadPreferences(db: Db): Promise<void> {
  const rows = await db.select().from(settings);
  const get = (key: string) => rows.find((r) => r.key === key)?.valueJson;
  const theme = get('theme');
  const language = get('language');
  const lead = get('reminder_lead_minutes');
  const alarm = get('reminder_as_alarm');
  const name = get('profile_name');
  const mapOn = get('map_on_workouts');
  const mapLive = get('map_live_recording');
  const mapNet = get('map_online');
  const steps = get('count_steps');
  const keep = get('keep_workouts');
  state = {
    theme: THEMES.find((t) => t === theme) ?? 'system',
    language: LANGUAGES.find((l) => l === language) ?? 'system',
    reminderLeadMinutes: LEAD_MINUTE_OPTIONS.find((m) => String(m) === lead) ?? 0,
    reminderAsAlarm: alarm === 'true',
    mapOnWorkouts: mapOn === 'true',
    liveMapWhileRecording: mapLive === 'true',
    // Before this setting existed, turning the map on meant the internet map.
    mapOnline: mapNet === undefined || mapNet === null ? mapOn === 'true' : mapNet === 'true',
    countSteps: steps === 'true',
    keepWorkouts: KEEP_OPTIONS.find((k) => k === keep) ?? 'week',
    profileName: typeof name === 'string' ? cleanProfileName(name) : null,
  };
  applyLanguage();
  emit();
}

export async function setThemePreference(db: Db, theme: ThemePreference): Promise<void> {
  state = { ...state, theme };
  emit();
  await save(db, 'theme', theme);
}

export async function setLanguagePreference(db: Db, language: LanguagePreference): Promise<void> {
  state = { ...state, language };
  applyLanguage();
  emit();
  await save(db, 'language', language);
}

export async function setReminderLeadMinutes(db: Db, minutes: ReminderLeadMinutes): Promise<void> {
  state = { ...state, reminderLeadMinutes: minutes };
  emit();
  await save(db, 'reminder_lead_minutes', String(minutes));
}

export async function setReminderAsAlarm(db: Db, value: boolean): Promise<void> {
  state = { ...state, reminderAsAlarm: value };
  emit();
  await save(db, 'reminder_as_alarm', String(value));
}

/** Saves the name ('' = the person chose not to give one). */
export async function setProfileName(db: Db, name: string): Promise<void> {
  const clean = cleanProfileName(name);
  state = { ...state, profileName: clean };
  emit();
  await save(db, 'profile_name', clean);
}

/** Loads preferences once. Returns true when they are ready (avoids a flash of wrong theme). */
export function useLoadPreferences(db: Db): boolean {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    void loadPreferences(db)
      .catch(() => undefined) // fall back to defaults; the app must still start
      .finally(() => setLoaded(true));
  }, [db]);
  return loaded;
}

export async function setMapOnWorkouts(db: Db, value: boolean): Promise<void> {
  // The live map is part of the same permission to use the internet for maps.
  state = {
    ...state,
    mapOnWorkouts: value,
    liveMapWhileRecording: value && state.liveMapWhileRecording,
  };
  emit();
  await save(db, 'map_on_workouts', String(value));
  if (!value) await save(db, 'map_live_recording', 'false');
}

export async function setLiveMapWhileRecording(db: Db, value: boolean): Promise<void> {
  state = { ...state, liveMapWhileRecording: value };
  emit();
  await save(db, 'map_live_recording', String(value));
}

export async function setMapOnline(db: Db, value: boolean): Promise<void> {
  state = { ...state, mapOnline: value };
  emit();
  await save(db, 'map_online', String(value));
}

export async function setCountSteps(db: Db, value: boolean): Promise<void> {
  state = { ...state, countSteps: value };
  emit();
  await save(db, 'count_steps', String(value));
}

export async function setKeepWorkouts(db: Db, value: KeepWorkouts): Promise<void> {
  state = { ...state, keepWorkouts: value };
  emit();
  await save(db, 'keep_workouts', value);
}
