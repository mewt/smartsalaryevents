import type { Locale } from '../i18n/utils';

/** Format an ISO datetime in WIB (Asia/Jakarta), localized. */
export function formatDateTime(iso: string, locale: Locale): string {
  const d = new Date(iso);
  const fmt = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
  return fmt.format(d) + ' WIB';
}

/** Compact date for tickets: "10 July 2026, 09:00 WIB". */
export function formatTicketDate(iso: string, locale: Locale): string {
  const d = new Date(iso);
  const fmt = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
  return fmt.format(d) + ' WIB';
}

/** Date only, for deadlines/blog. */
export function formatDate(iso: string, locale: Locale): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

/** Normalize an Indonesian phone number to +62 form. */
export function normalizePhone(input: string): string {
  let p = input.replace(/[^\d+]/g, '');
  if (p.startsWith('0')) p = '+62' + p.slice(1);
  else if (p.startsWith('62')) p = '+' + p;
  else if (!p.startsWith('+')) p = '+62' + p;
  return p;
}
