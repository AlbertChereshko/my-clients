// Which data the app starts with: demo data or a clean base.
// VITE_DATA_MODE sets the default for the build. A choice made in Settings is stored
// in the browser and wins over the build setting.
export type DataMode = 'demo' | 'empty';

const KEY = 'mc.dataMode';

export function resolveDataMode(buildValue: string | undefined, stored: string | null): DataMode {
  if (stored === 'demo' || stored === 'empty') return stored;
  return buildValue === 'empty' ? 'empty' : 'demo';
}

export function loadDataMode(): DataMode {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    // storage unavailable: fall back to the build setting
  }
  return resolveDataMode(import.meta.env.VITE_DATA_MODE, stored);
}

export function saveDataMode(mode: DataMode): void {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // ignore
  }
}
