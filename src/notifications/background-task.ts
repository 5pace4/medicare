import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

import { handleReminderResponse } from './actions';
import { BACKGROUND_TASK } from './config';

// Module scope on purpose: when the app is killed, Android starts the JS bundle headlessly and
// the task must already be defined by the time the button tap is delivered.
TaskManager.defineTask<Notifications.NotificationTaskPayload>(BACKGROUND_TASK, async ({ data }) => {
  if ('actionIdentifier' in data) await handleReminderResponse(data);
});

void Notifications.registerTaskAsync(BACKGROUND_TASK);
