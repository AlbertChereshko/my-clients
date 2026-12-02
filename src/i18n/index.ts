import { ref } from 'vue';
import en from './en.json';
import ru from './ru.json';
import uk from './uk.json';
import de from './de.json';

export type Lang = 'en' | 'ru' | 'uk' | 'de';

export const LANGS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'uk', label: 'Українська' },
  { code: 'de', label: 'Deutsch' },
];

const messages: Record<Lang, Record<string, unknown>> = { en, ru, uk, de };
const intlLocales: Record<Lang, string> = { en: 'en-IE', ru: 'ru-RU', uk: 'uk-UA', de: 'de-DE' };
const KEY = 'mc.lang';

function loadLang(): Lang {
  try {
    const v = localStorage.getItem(KEY) as Lang | null;
    if (v && v in messages) return v;
  } catch {
    // storage unavailable
  }
  return 'en';
}

/** Current language. Reading it inside a template or computed makes the view update on change. */
export const locale = ref<Lang>(loadLang());
document.documentElement.lang = locale.value;

export function setLang(lang: Lang): void {
  locale.value = lang;
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // ignore
  }
}

/** Translate a key like "today.pastOpen". Falls back to English, then to the key itself. */
export function t(key: string, params?: Record<string, string | number>): string {
  const lookup = (lang: Lang) =>
    key.split('.').reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      messages[lang],
    );
  const value = lookup(locale.value) ?? lookup('en');
  let text = typeof value === 'string' ? value : key;
  if (params) {
    for (const [name, v] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(v));
  }
  return text;
}

/** Translate a key whose value is a list of strings, e.g. "help.master". Returns [] if missing. */
export function tList(key: string): string[] {
  const lookup = (lang: Lang) =>
    key.split(".").reduce<unknown>(
      (node, part) => (node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined),
      messages[lang],
    );
  const value = lookup(locale.value) ?? lookup("en");
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

/** Locale used for Intl formatting of dates and money */
export function intlLocale(): string {
  return intlLocales[locale.value];
}
