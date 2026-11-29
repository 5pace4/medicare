// Release builds shrink resources, and the alarm tone is only looked up by name at runtime (the
// notification channel asks Android for "alarm"), so the shrinker would delete it. This writes a
// keep rule next to the sound that expo-notifications copies into res/raw.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const KEEP_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools" tools:keep="@raw/alarm" />
`;

module.exports = function withKeepAlarmSound(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const raw = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/raw');
      fs.mkdirSync(raw, { recursive: true });
      fs.writeFileSync(path.join(raw, 'medicare_keep.xml'), KEEP_XML);
      return cfg;
    },
  ]);
};
