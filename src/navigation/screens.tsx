import type { ComponentType } from 'react';

import { AddAppointmentScreen } from '@/screens/AddAppointmentScreen';
import { AppointmentDetailScreen } from '@/screens/AppointmentDetailScreen';
import { BackupScreen } from '@/screens/BackupScreen';
import { DoctorListScreen } from '@/screens/DoctorListScreen';
import { DoctorScreen } from '@/screens/DoctorScreen';
import { AddMedicineScreen } from '@/screens/AddMedicineScreen';
import { AddTaskScreen } from '@/screens/AddTaskScreen';
import { EditAppointmentScreen } from '@/screens/EditAppointmentScreen';
import { EditMedicineScreen } from '@/screens/EditMedicineScreen';
import { MainScreen } from '@/screens/MainScreen';
import { AboutScreen } from '@/screens/AboutScreen';
import { SettingsLanguageScreen } from '@/screens/SettingsLanguageScreen';
import { OfflineMapsScreen } from '@/screens/OfflineMapsScreen';
import { SettingsMapScreen } from '@/screens/SettingsMapScreen';
import { SettingsRemindersScreen } from '@/screens/SettingsRemindersScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { SettingsThemeScreen } from '@/screens/SettingsThemeScreen';
import { WorkoutRecordScreen } from '@/screens/WorkoutRecordScreen';
import { WorkoutScreen } from '@/screens/WorkoutScreen';
import { WorkoutShareScreen } from '@/screens/WorkoutShareScreen';

import type { RouteName, RouteParams } from './routes';

export interface ScreenDefinition<K extends RouteName> {
  /** i18n key for the stack header title. Omit when the screen draws its own header. */
  titleKey?: string;
  Component: ComponentType<{ params: RouteParams[K] }>;
}

export const screens: { [K in RouteName]: ScreenDefinition<K> } = {
  main: { Component: MainScreen },
  addMedicine: { titleKey: 'form.title', Component: AddMedicineScreen },
  editMedicine: { titleKey: 'form.editTitle', Component: EditMedicineScreen },
  addTask: { titleKey: 'tasks.addTitle', Component: AddTaskScreen },
  // The same screen as editing a medicine: it reads the kind from the saved item.
  editTask: { titleKey: 'tasks.editTitle', Component: EditMedicineScreen },
  workoutRecord: { titleKey: 'workouts.title', Component: WorkoutRecordScreen },
  workout: { titleKey: 'workouts.title', Component: WorkoutScreen },
  workoutShare: { titleKey: 'workouts.share.title', Component: WorkoutShareScreen },
  appointment: { titleKey: 'appointment.title', Component: AppointmentDetailScreen },
  addAppointment: { titleKey: 'appointment.addTitle', Component: AddAppointmentScreen },
  editAppointment: { titleKey: 'appointment.editTitle', Component: EditAppointmentScreen },
  doctor: { titleKey: 'doctors.title', Component: DoctorScreen },
  // Draws its own header: the title is the specialty.
  doctorList: { Component: DoctorListScreen },
  profile: { titleKey: 'profile.title', Component: ProfileScreen },
  backup: { titleKey: 'backup.title', Component: BackupScreen },
  settingsLanguage: { titleKey: 'settings.language', Component: SettingsLanguageScreen },
  settingsTheme: { titleKey: 'settings.theme', Component: SettingsThemeScreen },
  settingsReminders: { titleKey: 'settings.reminders', Component: SettingsRemindersScreen },
  settingsMap: { titleKey: 'settings.map.title', Component: SettingsMapScreen },
  settingsOfflineMaps: { titleKey: 'settings.maps.title', Component: OfflineMapsScreen },
  about: { titleKey: 'settings.about', Component: AboutScreen },
};
