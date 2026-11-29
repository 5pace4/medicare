/**
 * Writes assets/sounds/alarm.wav: a 60 second alarm tone made of beeps (four short beeps, a pause,
 * repeat). It is synthesized here, so there is no third-party sound and no licence to track.
 * 8 kHz, 8-bit, mono keeps it near 0.5 MB. Android stores .wav resources uncompressed.
 *
 * Run: node scripts/make-alarm-sound.js
 */
const fs = require('fs');
const path = require('path');

const RATE = 8000;
const SECONDS = 60;
const AMPLITUDE = 100; // of 127, leaves headroom so the tone never clips
const BEEP_S = 0.14;
const GAP_S = 0.09;
const BEEPS = 4;
const PAUSE_S = 0.7;
const LOW_HZ = 1000;
const HIGH_HZ = 1500;

const total = RATE * SECONDS;
const samples = Buffer.alloc(total, 128); // 128 = silence for unsigned 8-bit

const cycle = BEEPS * (BEEP_S + GAP_S) + PAUSE_S;
for (let i = 0; i < total; i++) {
  const t = i / RATE;
  const inCycle = t % cycle;
  const slot = inCycle / (BEEP_S + GAP_S);
  const beepIndex = Math.floor(slot);
  const withinSlot = (slot - beepIndex) * (BEEP_S + GAP_S);
  if (beepIndex >= BEEPS || withinSlot >= BEEP_S) continue;
  // The second pair of beeps is higher, which stands out against background noise.
  const hz = beepIndex % 2 === 0 ? LOW_HZ : HIGH_HZ;
  // A short fade in and out avoids clicks.
  const edge = Math.min(1, withinSlot / 0.008, (BEEP_S - withinSlot) / 0.008);
  samples[i] = Math.round(128 + AMPLITUDE * edge * Math.sin(2 * Math.PI * hz * t));
}

const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + total, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16); // fmt chunk size
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE, 28); // byte rate = rate * channels * bytes per sample
header.writeUInt16LE(1, 32); // block align
header.writeUInt16LE(8, 34); // bits per sample
header.write('data', 36);
header.writeUInt32LE(total, 40);

const out = path.join(__dirname, '..', 'assets', 'sounds', 'alarm.wav');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([header, samples]));
console.log(`wrote ${out} (${header.length + total} bytes)`);
