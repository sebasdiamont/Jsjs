function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function deriveAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveKey'
  ]);
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 100_000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function createVaultCredentials(
  password: string
): Promise<{ saltB64: string; verifierB64: string; key: CryptoKey }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveAesKey(password, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const payload = new TextEncoder().encode('KURO_VAULT_OK_V2');
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, payload);
  const combined = new Uint8Array(iv.length + cipher.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(cipher), iv.length);
  return {
    saltB64: bytesToBase64(salt),
    verifierB64: bytesToBase64(combined),
    key
  };
}

export async function verifyAndUnlockVault(
  password: string,
  auth: { saltB64: string; verifierB64: string }
): Promise<CryptoKey | null> {
  try {
    const salt = base64ToBytes(auth.saltB64);
    const key = await deriveAesKey(password, salt);
    const combined = base64ToBytes(auth.verifierB64);
    const iv = combined.slice(0, 12);
    const cipher = combined.slice(12);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
    const text = new TextDecoder().decode(plain);
    return text === 'KURO_VAULT_OK_V2' ? key : null;
  } catch {
    return null;
  }
}

export async function encryptBufferWithKey(
  key: CryptoKey,
  data: ArrayBuffer
): Promise<{ ivB64: string; ciphertext: ArrayBuffer }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  return { ivB64: bytesToBase64(iv), ciphertext };
}

export async function decryptBufferWithKey(
  key: CryptoKey,
  ivB64: string,
  ciphertext: ArrayBuffer
): Promise<ArrayBuffer> {
  const iv = base64ToBytes(ivB64);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, key, ciphertext);
}
