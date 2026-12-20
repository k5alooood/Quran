/**
 * Standard WebCrypto end-to-end encryption helpers for future optional sync.
 * Uses PBKDF2-SHA256 + AES-256-GCM with random salt, random IV, and AAD binding.
 * Never store plaintext user passphrase or recovered key in localStorage.
 */

export interface EncryptedSyncEnvelope {
  readonly schemaVersion: 1;
  readonly deviceId: string;
  readonly saltB64: string;
  readonly ivB64: string;
  readonly ciphertextB64: string;
  readonly iterations: number;
}

const DEFAULT_ITERATIONS = 100_000;

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const buf = new ArrayBuffer(bin.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptSyncPayload(
  plaintextJson: string,
  passphrase: string,
  deviceId: string,
  iterations = DEFAULT_ITERATIONS,
): Promise<EncryptedSyncEnvelope> {
  if (!passphrase || passphrase.length < 8) {
    throw new Error('مفتاح التشفير يجب أن يكون ٨ أحرف على الأقل.');
  }
  const saltBuf = new ArrayBuffer(16);
  const salt = new Uint8Array(saltBuf);
  crypto.getRandomValues(salt);

  const ivBuf = new ArrayBuffer(12);
  const iv = new Uint8Array(ivBuf);
  crypto.getRandomValues(iv);

  const key = await deriveAesKey(passphrase, salt, iterations);
  const enc = new TextEncoder();
  const aad = enc.encode(`qurankareem-sync:v1:${deviceId}`);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aad },
    key,
    enc.encode(plaintextJson),
  );

  return {
    schemaVersion: 1,
    deviceId,
    saltB64: toBase64(salt),
    ivB64: toBase64(iv),
    ciphertextB64: toBase64(new Uint8Array(cipherBuf)),
    iterations,
  };
}

export async function decryptSyncPayload(
  envelope: EncryptedSyncEnvelope,
  passphrase: string,
): Promise<string> {
  const salt = fromBase64(envelope.saltB64);
  const iv = fromBase64(envelope.ivB64);
  const ciphertext = fromBase64(envelope.ciphertextB64);
  const key = await deriveAesKey(passphrase, salt, envelope.iterations);
  const enc = new TextEncoder();
  const aad = enc.encode(`qurankareem-sync:v${envelope.schemaVersion}:${envelope.deviceId}`);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData: aad },
    key,
    ciphertext,
  );
  return new TextDecoder().decode(plainBuf);
}
