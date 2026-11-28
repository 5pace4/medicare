import { gcm } from '@noble/ciphers/aes.js';
import { bytesToUtf8, utf8ToBytes } from '@noble/ciphers/utils.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';

/**
 * Passphrase encryption for backup files: scrypt -> AES-256-GCM (authenticated, so a wrong
 * passphrase or a tampered file fails cleanly). Pure JS (@noble, MIT, independently audited), no
 * native module. Random bytes are injected so this stays free of Expo imports.
 *
 * KDF parameters are stored in the file, so the cost can be raised later without breaking old
 * backups. On import they are bounded: a hostile file must not be able to ask for gigabytes.
 */

export const ENCRYPTED_FORMAT = 1;
export const MIN_PASSPHRASE_LENGTH = 8;
const AAD = utf8ToBytes('medicare-backup-v1');

export interface KdfParams {
  N: number;
  r: number;
  p: number;
}

/** 32 MB of memory, ~0.1 s native / a few seconds in pure JS on a low-end phone. */
export const DEFAULT_KDF: KdfParams = { N: 2 ** 15, r: 8, p: 1 };
const MAX_KDF: KdfParams = { N: 2 ** 16, r: 8, p: 2 };
const SALT_BYTES = 16;
const NONCE_BYTES = 12;

export type RandomBytes = (length: number) => Uint8Array;

export interface EncryptedBackup {
  app: 'medicare';
  encrypted: true;
  format: typeof ENCRYPTED_FORMAT;
  kdf: { name: 'scrypt' } & KdfParams & { salt: string };
  cipher: 'aes-256-gcm';
  nonce: string;
  ciphertext: string;
}

export type DecryptFailure = 'not_encrypted' | 'unsupported' | 'wrong_passphrase';

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function deriveKey(
  passphrase: string,
  salt: Uint8Array,
  { N, r, p }: KdfParams,
  onProgress?: (fraction: number) => void,
): Promise<Uint8Array> {
  return scryptAsync(passphrase.normalize('NFKC'), salt, {
    N,
    r,
    p,
    dkLen: 32,
    asyncTick: 20, // yield to the UI thread regularly so the app does not freeze
    onProgress,
  });
}

export async function encryptBackup(
  plaintext: string,
  passphrase: string,
  randomBytes: RandomBytes,
  params: KdfParams = DEFAULT_KDF,
  onProgress?: (fraction: number) => void,
): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const nonce = randomBytes(NONCE_BYTES);
  const key = await deriveKey(passphrase, salt, params, onProgress);
  const ciphertext = gcm(key, nonce, AAD).encrypt(utf8ToBytes(plaintext));
  const file: EncryptedBackup = {
    app: 'medicare',
    encrypted: true,
    format: ENCRYPTED_FORMAT,
    kdf: { name: 'scrypt', ...params, salt: toBase64(salt) },
    cipher: 'aes-256-gcm',
    nonce: toBase64(nonce),
    ciphertext: toBase64(ciphertext),
  };
  return JSON.stringify(file);
}

function isPowerOfTwo(n: number): boolean {
  return Number.isInteger(n) && n >= 2 && (n & (n - 1)) === 0;
}

/** Narrow check used by the UI to decide whether to ask for a passphrase. */
export function readEncryptedBackup(text: string): EncryptedBackup | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof json !== 'object' || json === null) return null;
  const f = json as Partial<EncryptedBackup>;
  if (f.app !== 'medicare' || f.encrypted !== true) return null;
  return f as EncryptedBackup;
}

export async function decryptBackup(
  file: EncryptedBackup,
  passphrase: string,
  onProgress?: (fraction: number) => void,
): Promise<{ ok: true; text: string } | { ok: false; reason: DecryptFailure }> {
  const { kdf } = file;
  const supported =
    file.format === ENCRYPTED_FORMAT &&
    file.cipher === 'aes-256-gcm' &&
    kdf?.name === 'scrypt' &&
    isPowerOfTwo(kdf.N) &&
    kdf.N <= MAX_KDF.N &&
    Number.isInteger(kdf.r) &&
    kdf.r >= 1 &&
    kdf.r <= MAX_KDF.r &&
    Number.isInteger(kdf.p) &&
    kdf.p >= 1 &&
    kdf.p <= MAX_KDF.p &&
    typeof kdf.salt === 'string' &&
    typeof file.nonce === 'string' &&
    typeof file.ciphertext === 'string';
  if (!supported) return { ok: false, reason: 'unsupported' };

  try {
    const salt = fromBase64(kdf.salt);
    const nonce = fromBase64(file.nonce);
    if (nonce.length !== NONCE_BYTES || salt.length < 8)
      return { ok: false, reason: 'unsupported' };
    const key = await deriveKey(passphrase, salt, kdf, onProgress);
    const plain = gcm(key, nonce, AAD).decrypt(fromBase64(file.ciphertext));
    return { ok: true, text: bytesToUtf8(plain) };
  } catch {
    // GCM tag mismatch: wrong passphrase or modified file; indistinguishable by design.
    return { ok: false, reason: 'wrong_passphrase' };
  }
}
