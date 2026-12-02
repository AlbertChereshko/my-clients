// Fingerprint / face unlock through WebAuthn with the device's own authenticator.
// The phone checks the finger; this app only remembers that a credential was created here.
// Limitation: without a server, the assertion is not verified cryptographically. This is a local
// convenience lock, the same level as the PIN.

const KEY = 'mc.bio';

const toBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
};
const fromBase64 = (value: string): Uint8Array<ArrayBuffer> => {
  const raw = atob(value);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};
const randomBytes = (n: number): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(new ArrayBuffer(n)));

export async function biometricAvailable(): Promise<boolean> {
  if (!window.PublicKeyCredential || !navigator.credentials) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function hasBiometric(): boolean {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

/** Creates a platform credential bound to this device. Must run after the user has unlocked the app. */
export async function enableBiometric(): Promise<void> {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: 'My Clients' },
      user: { id: randomBytes(16), name: 'my-clients', displayName: 'My Clients' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error('no credential');
  localStorage.setItem(KEY, toBase64(new Uint8Array(cred.rawId)));
}

/** Asks the device to verify the user. Resolves true when the fingerprint or face was accepted. */
export async function unlockWithBiometric(): Promise<boolean> {
  const id = localStorage.getItem(KEY);
  if (!id) return false;
  try {
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [{ type: 'public-key', id: fromBase64(id) }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    return !!assertion;
  } catch {
    return false;
  }
}

export function disableBiometric(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
