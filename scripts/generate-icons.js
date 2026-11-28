// Generates the app icon set from geometry. No dependencies (own tiny PNG writer).
// Logo: two overlapping peaks (like an inverted V, each drawn as pill-shaped strokes) that read as an "M".
// Run: node scripts/generate-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'assets', 'images');
const SIZE = 1024;

const BRAND = [21, 112, 239]; // #1570EF
const WHITE = [255, 255, 255];
const MINT = [110, 231, 200]; // second peak
const CROSS = [26, 188, 156]; // where the peaks overlap

// Two peaks. Each is a polyline of 3 points; stroke radius gives the pill look.
const R = 62;
const PEAK_A = [
  [236, 748],
  [392, 304],
  [548, 748],
];
const PEAK_B = [
  [476, 748],
  [632, 304],
  [788, 748],
];

/** Signed distance (px) from point to a capsule segment, minus radius. */
function segDist(px, py, [ax, ay], [bx, by], r) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)) - r;
}

function peakDist(px, py, peak) {
  return Math.min(segDist(px, py, peak[0], peak[1], R), segDist(px, py, peak[1], peak[2], R));
}

const cover = (d) => Math.max(0, Math.min(1, 0.5 - d)); // 1px analytic anti-aliasing

/**
 * mode: 'full' (brand background), 'transparent' (colored logo on transparent),
 *       'mono' (white logo on transparent). scale shrinks the logo around the canvas center.
 */
function render({ mode, scale = 1 }) {
  const buf = Buffer.alloc(SIZE * SIZE * 4);
  const c = SIZE / 2;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      // map pixel back into logo space
      const lx = (x - c) / scale + c;
      const ly = (y - c) / scale + c;
      const dA = peakDist(lx, ly, PEAK_A) * scale;
      const dB = peakDist(lx, ly, PEAK_B) * scale;
      const cA = cover(dA);
      const cB = cover(dB);

      let color;
      let alpha;
      if (mode === 'mono') {
        color = WHITE;
        alpha = Math.max(cA, cB);
      } else {
        const wA = cA * (1 - cB);
        const wB = cB * (1 - cA);
        const wAB = cA * cB;
        const wSum = wA + wB + wAB;
        const logoAlpha = Math.max(cA, cB);
        color =
          wSum > 0
            ? [0, 1, 2].map((i) => (WHITE[i] * wA + MINT[i] * wB + CROSS[i] * wAB) / wSum)
            : WHITE;
        if (mode === 'full') {
          const out = [0, 1, 2].map((i) => BRAND[i] * (1 - logoAlpha) + color[i] * logoAlpha);
          const o = (y * SIZE + x) * 4;
          buf[o] = out[0];
          buf[o + 1] = out[1];
          buf[o + 2] = out[2];
          buf[o + 3] = 255;
          continue;
        }
        alpha = logoAlpha;
      }
      const o = (y * SIZE + x) * 4;
      buf[o] = color[0];
      buf[o + 1] = color[1];
      buf[o + 2] = color[2];
      buf[o + 3] = Math.round(alpha * 255);
    }
  }
  return buf;
}

function png(rgba) {
  const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
  for (let y = 0; y < SIZE; y++) {
    raw[y * (SIZE * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (SIZE * 4 + 1) + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const files = {
  'icon.png': { mode: 'full', scale: 1 },
  // Adaptive icon: Android masks to ~66% safe zone, so the logo is drawn smaller.
  'android-icon-foreground.png': { mode: 'transparent', scale: 0.78 },
  'android-icon-monochrome.png': { mode: 'mono', scale: 0.78 },
  'splash-icon.png': { mode: 'transparent', scale: 0.9 },
};

fs.mkdirSync(OUT, { recursive: true });
for (const [name, opts] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), png(render(opts)));
  console.log('wrote', name);
}
