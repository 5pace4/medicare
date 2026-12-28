// Keeps release builds small and fast (budget: APK under 10 MB, see CLAUDE.md 1.2).
// Applies Gradle properties during `expo prebuild`; no runtime code, no extra dependency.
const { withGradleProperties } = require('expo/config-plugins');

const PROPERTIES = {
  // 64-bit and 32-bit ARM. arm64-v8a alone fails to install ("App not installed as app isn't
  // compatible with your phone") on phones that run a 32-bit Android build, which includes many
  // budget phones with 64-bit chips. x86 is left out: only emulators and Chromebooks (ADR-0005).
  reactNativeArchitectures: 'arm64-v8a,armeabi-v7a',
  // R8 code shrinking + resource shrinking in release builds.
  'android.enableMinifyInReleaseBuilds': 'true',
  'android.enableShrinkResourcesInReleaseBuilds': 'true',
  'android.enablePngCrunchInReleaseBuilds': 'true',
  // Store the native libraries compressed inside the APK (they are unpacked on install). The file
  // to share is much smaller; the phone uses a little more storage once installed.
  'expo.useLegacyPackaging': 'true',
};

module.exports = function withReleaseSize(config) {
  return withGradleProperties(config, (cfg) => {
    cfg.modResults = cfg.modResults.filter(
      (item) => !(item.type === 'property' && item.key in PROPERTIES),
    );
    for (const [key, value] of Object.entries(PROPERTIES)) {
      cfg.modResults.push({ type: 'property', key, value });
    }
    return cfg;
  });
};
