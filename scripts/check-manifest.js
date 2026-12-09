// Privacy policy checks (CLAUDE.md 4.4, ADR-0007):
//  - release builds may hold INTERNET only for the optional workout map; unused permissions are removed
//  - Android auto-backup must be off
// When a release APK exists it is inspected directly with aapt2 (the real proof).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const appJson = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const problems = [];

if (!(appJson.expo?.plugins ?? []).includes('./plugins/release-permissions')) {
  problems.push('app.json: plugins must include ./plugins/release-permissions');
}
if ((appJson.expo?.android?.blockedPermissions ?? []).includes('android.permission.INTERNET')) {
  problems.push(
    'app.json: do not put INTERNET in blockedPermissions (it also strips debug builds and breaks Metro)',
  );
}
if (appJson.expo?.android?.allowBackup !== false) {
  problems.push('app.json: android.allowBackup must be false');
}

const overlay = path.join(root, 'android', 'app', 'src', 'release', 'AndroidManifest.xml');
if (fs.existsSync(path.join(root, 'android'))) {
  if (!fs.existsSync(overlay) || !/tools:node="remove"/.test(fs.readFileSync(overlay, 'utf8'))) {
    problems.push('android/app/src/release/AndroidManifest.xml missing or not removing unused permissions');
  }
}

// Inspect the real release APK when present.
const apkDir = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'release');
const sdk = process.env.ANDROID_HOME || path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
const btDir = path.join(sdk, 'build-tools');
if (fs.existsSync(apkDir) && fs.existsSync(btDir)) {
  const versions = fs.readdirSync(btDir).sort().reverse();
  const aapt2 = versions
    .map((v) => path.join(btDir, v, process.platform === 'win32' ? 'aapt2.exe' : 'aapt2'))
    .find((p) => fs.existsSync(p));
  const apk = fs.readdirSync(apkDir).find((f) => f.endsWith('.apk'));
  if (aapt2 && apk) {
    const out = execFileSync(aapt2, ['dump', 'permissions', path.join(apkDir, apk)], {
      encoding: 'utf8',
    });
    // INTERNET is allowed (optional workout map, ADR-0007); report it so it is never a surprise.
    console.log(
      /android\.permission\.INTERNET/.test(out)
        ? `Release APK ${apk}: INTERNET present (workout map only, ADR-0007).`
        : `Release APK ${apk}: no INTERNET permission.`,
    );
    for (const unused of ['SYSTEM_ALERT_WINDOW', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE']) {
      if (out.includes(`android.permission.${unused}`)) {
        problems.push(`release APK ${apk} declares unused permission ${unused}`);
      }
    }
  }
}

if (problems.length) {
  console.error('Manifest check FAILED:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Manifest check OK.');
