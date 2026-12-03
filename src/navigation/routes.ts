/**
 * Route map: route name -> params (undefined = no params).
 * To add a screen: 1) add it here, 2) register it in `screens.tsx`.
 */
export type RouteParams = {
  main: undefined;
  addMedicine: undefined;
  editMedicine: { id: string };
  addTask: undefined;
  editTask: { id: string };
  appointment: { id: string };
  /** `followUpOf`: id of the earlier visit to copy the doctor details and open items from. */
  /** `doctor`: a directory doctor and which of their places to start the visit from. */
  addAppointment: { followUpOf: string | null; doctor?: { id: string; place: number } };
  doctor: { id: string };
  /** The doctors of a specialty, or of a search, hospital or area picked on the first page. */
  doctorList: { specialtyId?: string; hospital?: string; area?: string; query?: string };
  editAppointment: { id: string };
  profile: undefined;
  backup: undefined;
  settingsLanguage: undefined;
  settingsTheme: undefined;
  settingsReminders: undefined;
  about: undefined;
};

export type RouteName = keyof RouteParams;
