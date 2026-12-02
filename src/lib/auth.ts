// Google sign-in shows the master's profile and will later identify them for sync.
// The client ID comes from VITE_GOOGLE_CLIENT_ID (see .env.example). Without it, sign-in is disabled.

export interface Profile {
  name: string;
  email: string;
  picture: string;
}

const KEY = 'mc.profile';
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

export function clearProfile(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** Reads name, email and picture from a Google ID token (JWT payload). Display only, not verified here. */
export function profileFromIdToken(jwt: string): Profile | null {
  try {
    const part = jwt.split('.')[1];
    const json = decodeURIComponent(
      atob(part.replace(/-/g, '+').replace(/_/g, '/'))
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    const payload = JSON.parse(json) as { name?: string; email?: string; picture?: string };
    return { name: payload.name ?? '', email: payload.email ?? '', picture: payload.picture ?? '' };
  } catch {
    return null;
  }
}

interface GoogleIdApi {
  initialize(config: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } };
  }
}

let scriptPromise: Promise<void> | null = null;

/** Loads Google Identity Services once. */
export function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error('google script'));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

/** Renders Google's official button into el. onProfile receives the signed-in master's profile. */
export async function renderGoogleButton(el: HTMLElement, onProfile: (p: Profile) => void): Promise<void> {
  await loadGoogleScript();
  const id = window.google?.accounts.id;
  if (!id) return;
  id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: (r) => {
      const p = profileFromIdToken(r.credential);
      if (p) onProfile(p);
    },
  });
  id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 260 });
}
