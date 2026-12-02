import en from './en.json';

// Add de.json and ru.json here later. Keys stay the same, only values change.
const messages: Record<string, Record<string, unknown>> = { en };
const intlLocales: Record<string, string> = { en: 'en-IE' };

let current = 'en';

export function t(key: string, params?: Record<string, string | number>): string {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      messages[current],
    );
  let text = typeof value === 'string' ? value : key;
  if (params) {
    for (const [name, v] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(v));
  }
  return text;
}

/** Locale used for Intl formatting of dates and money */
export function intlLocale(): string {
  return intlLocales[current] ?? 'en-IE';
}
