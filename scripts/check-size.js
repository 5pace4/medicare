// Enforces the release size budget (CLAUDE.md 1.2). Run after `./gradlew assembleRelease`.
const fs = require('fs');
const path = require('path');

const BUDGET_BYTES = 10 * 1024 * 1024;
const dir = path.join(__dirname, '..', 'android', 'app', 'build', 'outputs', 'apk', 'release');

if (!fs.existsSync(dir)) {
  console.error('No release APK found. Build one first: cd android && ./gradlew assembleRelease');
  process.exit(2);
}

const apks = fs.readdirSync(dir).filter((f) => f.endsWith('.apk'));
if (apks.length === 0) {
  console.error(`No .apk in ${dir}`);
  process.exit(2);
}

let failed = false;
for (const apk of apks) {
  const bytes = fs.statSync(path.join(dir, apk)).size;
  const mb = (bytes / 1024 / 1024).toFixed(2);
  const ok = bytes <= BUDGET_BYTES;
  console.log(`${ok ? 'OK  ' : 'OVER'} ${apk}: ${mb} MB (budget 10 MB)`);
  if (!ok) failed = true;
}
process.exit(failed ? 1 : 0);
