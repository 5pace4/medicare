// Release builds hold only the permissions the app uses.
// INTERNET is kept for one reason: the optional workout map (Settings > Workout map, off by
// default, ADR-0007) loads map tile pictures. Nothing else in the app makes network calls.
// The overlay drops permissions the app never uses (push registration, draw-over-other-apps,
// legacy storage: backups go through the share sheet and the system file picker, which need none).
// Implemented as a release-only manifest overlay that removes them from the merge.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const OVERLAY = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
  <uses-permission android:name="com.google.android.c2dm.permission.RECEIVE" tools:node="remove" />
  <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" tools:node="remove" />
  <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" tools:node="remove" />
  <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" tools:node="remove" />
</manifest>
`;

module.exports = function withReleasePermissions(config) {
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
