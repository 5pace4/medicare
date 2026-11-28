// Fails if any installed package (whole tree) has a license outside the allow-list.
// Policy: open source only, no GPL/AGPL/proprietary (see CLAUDE.md 1.1).
const fs = require('fs');
const path = require('path');

const ALLOWED = new Set([
  'MIT',
  'MIT-0',
  'ISC',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'Unlicense',
  'Python-2.0',
  'MPL-2.0', // weak copyleft, file-level; accepted for build tooling (lightningcss)
  'CC-BY-4.0', // data only (caniuse-lite)
]);

/** True if the SPDX expression can be satisfied by allowed licenses ("A OR B" needs one). */
function isAllowed(expr) {
  const cleaned = expr.replace(/[()]/g, '').trim();
  return cleaned
    .split(/\s+OR\s+/i)
    .some((alt) => alt.split(/\s+AND\s+/i).every((part) => ALLOWED.has(part.trim())));
}

function licenseOf(pkg) {
  const l = pkg.license ?? pkg.licenses;
  if (!l) return 'UNKNOWN';
  if (typeof l === 'string') return l;
  if (Array.isArray(l)) return l.map((x) => x.type ?? x).join(' OR ');
  return l.type ?? 'UNKNOWN';
}

const seen = new Map();
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const p = path.join(dir, name);
    if (name.startsWith('@')) {
      walk(p);
      continue;
    }
    const pj = path.join(p, 'package.json');
    if (fs.existsSync(pj)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pj, 'utf8'));
        seen.set(`${pkg.name}@${pkg.version}`, licenseOf(pkg));
      } catch {
        /* ignore unreadable manifests */
      }
    }
    const nested = path.join(p, 'node_modules');
    if (fs.existsSync(nested)) walk(nested);
  }
}

const root = path.join(__dirname, '..', 'node_modules');
if (!fs.existsSync(root)) {
  console.error('node_modules missing. Run npm install first.');
  process.exit(2);
}
walk(root);

const bad = [...seen].filter(([, lic]) => !isAllowed(lic));
if (bad.length) {
  console.error(`License check FAILED (${bad.length}):`);
  for (const [name, lic] of bad) console.error(`- ${name}: ${lic}`);
  process.exit(1);
}
console.log(`License check OK: ${seen.size} packages, all open-source allow-list.`);
