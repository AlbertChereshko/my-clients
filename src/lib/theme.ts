// Two palettes are supported: 'rose' (warm beige and rose, default) and 'noir' (black and red).
// Colours live in CSS variables, so a new palette is a new block in styles/theme.css.

export type ThemeName = 'rose' | 'noir';
const KEY = 'mc.theme';

export function currentTheme(): ThemeName {
  return document.documentElement.dataset.theme === 'noir' ? 'noir' : 'rose';
}

export function applyTheme(name: ThemeName): void {
  document.documentElement.dataset.theme = name;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', name === 'noir' ? '#111113' : '#b76e79');
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // ignore, theme resets on reload
  }
}

export function loadTheme(): void {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    saved = null;
  }
  applyTheme(saved === 'noir' ? 'noir' : 'rose');
}

export function toggleTheme(): ThemeName {
  const next: ThemeName = currentTheme() === 'rose' ? 'noir' : 'rose';
  applyTheme(next);
  return next;
}
