import * as Notifications from 'expo-notifications';

// A reminder that fires while the app is open must still be seen and heard.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
