// Offline-only guarantee: the RELEASE build must not hold the INTERNET permission.
// Debug builds keep it, because Metro (the dev server) is reached over a socket.
// The same overlay drops permissions the app never uses (draw-over-other-apps, legacy storage:
// backups go through the share sheet and the system file picker, which need neither).
// Implemented as a release-only manifest overlay that removes the permission from the merge.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const OVERLAY = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
  <uses-permission android:name="android.permission.INTERNET" tools:node="remove" />
  <uses-permission android:name="com.google.android.c2dm.permission.RECEIVE" tools:node="remove" />
  <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" tools:node="remove" />
  <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" tools:node="remove" />
  <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" tools:node="remove" />
</manifest>
`;

module.exports = function withReleaseNoInternet(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'release');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'AndroidManifest.xml'), OVERLAY);
      return cfg;
    },
  ]);
};
