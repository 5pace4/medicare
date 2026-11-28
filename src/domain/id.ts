/**
 * UUIDv7 (RFC 9562): 48-bit unix-ms timestamp + random bits. Time-sortable, safe for
 * client-side generation. `random` is injected so this stays pure and testable.
 */
export function uuidv7(nowMs: number, random: (byteLength: number) => Uint8Array): string {
  const bytes = new Uint8Array(16);
  bytes.set(random(16).subarray(0, 16));

  // 48-bit big-endian timestamp. Use division (not bit shifts) - JS shifts are 32-bit.
  let ts = Math.floor(nowMs);
  for (let i = 5; i >= 0; i--) {
    bytes[i] = ts % 256;
    ts = Math.floor(ts / 256);
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70; // version 7
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80; // variant 10

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
