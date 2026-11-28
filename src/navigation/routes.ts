/**
 * Route map: route name -> params (undefined = no params).
 * To add a screen: 1) add it here, 2) register it in `screens.tsx`.
 */
export type RouteParams = {
  main: undefined;
  addMedicine: undefined;
  editMedicine: { id: string };
  appointment: { id: string };
  /** `followUpOf`: id of the earlier visit to copy the doctor details and open items from. */
  addAppointment: { followUpOf: string | null };
  editAppointment: { id: string };
  settings: undefined;
  backup: undefined;
  settingsLanguage: undefined;
  settingsTheme: undefined;
  settingsReminders: undefined;
  about: undefined;
};

export type RouteName = keyof RouteParams;
