import id from './id.json';
import en from './en.json';

export const locales = ['id', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'id';

const dictionaries: Record<Locale, Record<string, string>> = { id, en };

export function isLocale(value: string | undefined): value is Locale {
  return value === 'id' || value === 'en';
}

/** Extract the locale from a URL pathname (e.g. /en/events/x → 'en'). */
export function getLocaleFromUrl(url: URL): Locale {
  const seg = url.pathname.split('/').filter(Boolean)[0];
  return isLocale(seg) ? seg : defaultLocale;
}

/**
 * Returns a translation function bound to a locale.
 * Supports {placeholder} interpolation: t('detail.seatsLeft', { n: 5 }).
 */
export function useTranslations(locale: Locale) {
  const dict = dictionaries[locale] ?? dictionaries[defaultLocale];
  return function t(key: string, vars?: Record<string, string | number>): string {
    let value = dict[key] ?? dictionaries[defaultLocale][key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return value;
  };
}

/** Swap the locale segment of a path while preserving the rest (for the switcher). */
export function localizePath(pathname: string, target: Locale): string {
  const segments = pathname.split('/').filter(Boolean);
  if (isLocale(segments[0])) {
    segments[0] = target;
  } else {
    segments.unshift(target);
  }
  return '/' + segments.join('/');
}
