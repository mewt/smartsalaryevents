import QRCode from 'qrcode';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { EventRecord, Registration } from './types';
import { eventTitle } from './types';
import type { Locale } from '../i18n/utils';
import { useTranslations } from '../i18n/utils';
import { formatTicketDate } from './format';

const TICKET_DIR =
  import.meta.env.TICKET_STORAGE_PATH || process.env.TICKET_STORAGE_PATH || './data/tickets';
const SITE_URL = import.meta.env.SITE_URL || process.env.SITE_URL || 'https://event.smartsalarypro.com';
const BRAND = '#28b86a';

export async function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { width: 320, margin: 1, errorCorrectionLevel: 'M' });
}

interface TicketView {
  eventName: string;
  dateLabel: string;
  venue: string;
  attendee: string;
  company: string;
  shortId: string;
  qr: string;
  labels: ReturnType<typeof useTranslations>;
}

async function buildView(reg: Registration, event: EventRecord, locale: Locale): Promise<TicketView> {
  const t = useTranslations(locale);
  const venue =
    event.locationType === 'virtual'
      ? t('detail.online')
      : event.venueAddress || t('detail.online');
  return {
    eventName: eventTitle(event, locale),
    dateLabel: formatTicketDate(event.startDateTime, locale),
    venue,
    attendee: reg.fullName,
    company: reg.companyName || '-',
    shortId: reg.ticketUUID.slice(0, 8).toUpperCase(),
    qr: await qrDataUrl(reg.ticketUUID),
    labels: t,
  };
}

/** Self-contained HTML ticket card with inline styles (print-safe, no Tailwind needed). */
function cardHtml(v: TicketView): string {
  const t = v.labels;
  return `
  <div class="ticket">
    <div class="ticket-header">
      <div class="brand">
        <div class="logo">SSP</div>
        <div class="event-name">${escapeHtml(v.eventName)}</div>
      </div>
      <img class="qr" src="${v.qr}" alt="QR ${v.shortId}" />
    </div>
    <div class="ticket-body">
      <div class="meta">
        <div class="row"><span class="lbl">📅 ${t('ticket.date')}</span><span class="val">${escapeHtml(v.dateLabel)}</span></div>
        <div class="row"><span class="lbl">📍 ${t('ticket.venue')}</span><span class="val">${escapeHtml(v.venue)}</span></div>
      </div>
      <hr/>
      <div class="meta">
        <div class="row"><span class="lbl">${t('ticket.attendee')}</span><span class="val strong">${escapeHtml(v.attendee)}</span></div>
        <div class="row"><span class="lbl">${t('ticket.company')}</span><span class="val">${escapeHtml(v.company)}</span></div>
        <div class="row"><span class="lbl">${t('ticket.ticketNo')}</span><span class="val mono">#${v.shortId}</span></div>
      </div>
    </div>
    <div class="ticket-footer">
      <span>event.smartsalarypro.com</span>
      <span>smartsalarypro.com</span>
    </div>
  </div>`;
}

const CARD_CSS = `
  .ticket { width: 100%; max-width: 760px; margin: 0 auto; border-radius: 16px; overflow: hidden;
    box-shadow: 0 8px 30px rgba(0,0,0,.12); font-family: Inter, system-ui, Arial, sans-serif; background:#fff; }
  .ticket-header { background: ${BRAND}; color:#fff; padding: 22px 26px; display:flex; align-items:center;
    justify-content:space-between; gap:20px; }
  .brand { display:flex; align-items:center; gap:16px; }
  .logo { background:#fff; color:${BRAND}; font-weight:800; border-radius:10px; padding:8px 12px; font-size:18px; letter-spacing:1px; }
  .event-name { font-size: 22px; font-weight: 800; line-height:1.2; max-width: 420px; }
  .qr { width: 110px; height: 110px; background:#fff; border-radius:10px; padding:6px; }
  .ticket-body { padding: 22px 26px; color:#111827; }
  .meta { display:flex; flex-direction:column; gap:10px; }
  .row { display:flex; justify-content:space-between; gap:16px; font-size:14px; }
  .lbl { color:#6b7280; }
  .val { text-align:right; }
  .val.strong { font-weight:700; font-size:16px; }
  .mono { font-family: ui-monospace, Menlo, monospace; }
  hr { border:none; border-top:1px dashed #d1d5db; margin:16px 0; }
  .ticket-footer { background:#f3f4f6; color:#6b7280; padding:12px 26px; display:flex; justify-content:space-between; font-size:12px; }
`;

export function renderTicketCardCss(): string {
  return CARD_CSS;
}

export async function renderTicketCard(reg: Registration, event: EventRecord, locale: Locale): Promise<string> {
  const v = await buildView(reg, event, locale);
  return cardHtml(v);
}

function fullDocument(card: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"/>
  <style>
    @page { size: 210mm 148mm; margin: 0; }
    body { margin:0; padding: 14mm; background:#fff; }
    ${CARD_CSS}
  </style></head><body>${card}</body></html>`;
}

/**
 * Generate a PDF ticket via Puppeteer and store it at TICKET_STORAGE_PATH.
 * Returns the stored path, or null if Puppeteer/Chromium is unavailable
 * (the on-screen ticket viewer + browser Print remain the fallback).
 */
export async function generateTicketPdf(
  reg: Registration,
  event: EventRecord,
  locale: Locale
): Promise<string | null> {
  try {
    const { default: puppeteer } = await import('puppeteer');
    const card = await renderTicketCard(reg, event, locale);
    const html = fullDocument(card);
    const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      const dir = path.resolve(process.cwd(), TICKET_DIR, event.slug);
      await fs.mkdir(dir, { recursive: true });
      const file = path.join(dir, `${reg.ticketUUID}.pdf`);
      await page.pdf({ path: file, width: '210mm', height: '148mm', printBackground: true });
      return file;
    } finally {
      await browser.close();
    }
  } catch (err) {
    console.warn('[ticket] PDF generation unavailable, falling back to on-screen ticket:', err);
    return null;
  }
}

export function ticketPdfPath(slug: string, uuid: string): string {
  return path.resolve(process.cwd(), TICKET_DIR, slug, `${uuid}.pdf`);
}

export { SITE_URL };

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)
  );
}
