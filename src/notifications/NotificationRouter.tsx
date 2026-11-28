import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';

import { useNavigation } from '@/navigation/navigation';

import { readData } from './actions';

/**
 * Opens the visit when its reminder is tapped, whether the app was running or started by the
 * tap. Reminder buttons are handled elsewhere (`actions.ts`); this only reacts to the plain tap.
 * Renders nothing; must sit inside the navigation provider.
 */
export function NotificationRouter() {
  const nav = useNavigation();
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = response.notification.request;
    const key = `${identifier}:${response.notification.date}`;
    if (handled.current === key) return;
    handled.current = key;
    const { appointmentId } = readData(content);
    if (typeof appointmentId === 'string') nav.navigate('appointment', { id: appointmentId });
  }, [response, nav]);

  return null;
}
