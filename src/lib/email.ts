import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { EventRecord, Registration } from './types';
import { eventTitle } from './types';
import type { Locale } from '../i18n/utils';
import { useTranslations } from '../i18n/utils';
import { formatTicketDate } from './format';

const MJ_KEY = import.meta.env.MAILJET_API_KEY || process.env.MAILJET_API_KEY || '';
const MJ_SECRET = import.meta.env.MAILJET_SECRET_KEY || process.env.MAILJET_SECRET_KEY || '';
const FROM_EMAIL = import.meta.env.MAIL_FROM_EMAIL || process.env.MAIL_FROM_EMAIL || 'events@smartsalarypro.com';
const FROM_NAME = import.meta.env.MAIL_FROM_NAME || process.env.MAIL_FROM_NAME || 'SmartSalaryPro Events';
const SITE_URL = import.meta.env.SITE_URL || process.env.SITE_URL || 'https://event.smartsalarypro.com';

interface SendArgs {
  reg: Registration;
  event: EventRecord;
  locale: Locale;
  pdfPath: string | null;
}

function emailHtml(args: SendArgs): { subject: string; html: string } {
  const { reg, event, locale } = args;
  const t = useTranslations(locale);
  const name = eventTitle(event, locale);
  const ticketUrl = `${SITE_URL}/tickets/${reg.ticketUUID}`;
  const subject = locale === 'en' ? `Your ticket: ${name}` : `Tiket Anda: ${name}`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#111827">
      <div style="background:#28b86a;color:#fff;padding:24px;border-radius:12px 12px 0 0">
        <h1 style="margin:0;font-size:20px">${t('success.title')}</h1>
      </div>
      <div style="padding:24px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px">
        <p>${locale === 'en' ? 'Hi' : 'Halo'} ${escapeHtml(reg.fullName)},</p>
        <p>${t('success.message')}</p>
        <table style="width:100%;font-size:14px;margin:16px 0">
          <tr><td style="color:#6b7280;padding:4px 0">${t('detail.about')}</td><td style="text-align:right;font-weight:600">${escapeHtml(name)}</td></tr>
          <tr><td style="color:#6b7280;padding:4px 0">${t('ticket.date')}</td><td style="text-align:right">${formatTicketDate(event.startDateTime, locale)}</td></tr>
          <tr><td style="color:#6b7280;padding:4px 0">${t('ticket.ticketNo')}</td><td style="text-align:right;font-family:monospace">#${reg.ticketUUID.slice(0, 8).toUpperCase()}</td></tr>
        </table>
        <a href="${ticketUrl}" style="display:inline-block;background:#28b86a;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600">${t('success.viewTicket')}</a>
        <p style="color:#6b7280;font-size:12px;margin-top:24px">event.smartsalarypro.com</p>
      </div>
    </div>`;
  return { subject, html };
}

async function attachment(pdfPath: string | null, filename: string) {
  if (!pdfPath) return undefined;
  try {
    const buf = await fs.readFile(pdfPath);
    return [{ ContentType: 'application/pdf', Filename: filename, Base64Content: buf.toString('base64') }];
  } catch {
    return undefined;
  }
}

/**
 * Send confirmation + ticket. Uses Mailjet when credentials are present;
 * otherwise writes the email to data/outbox/ so the flow is testable offline.
 */
export async function sendConfirmation(args: SendArgs): Promise<{ sent: boolean; via: string }> {
  const { reg, event } = args;
  const { subject, html } = emailHtml(args);
  const filename = `ticket-${reg.ticketUUID.slice(0, 8)}.pdf`;

  if (!MJ_KEY || !MJ_SECRET) {
    const dir = path.resolve(process.cwd(), 'data', 'outbox');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(
      path.join(dir, `${reg.ticketUUID}.html`),
      `<!-- To: ${reg.email} | Subject: ${subject} -->\n${html}`,
      'utf-8'
    );
    console.warn(`[email] Mailjet not configured — wrote confirmation to data/outbox/${reg.ticketUUID}.html`);
    return { sent: false, via: 'outbox' };
  }

  const { default: Mailjet } = await import('node-mailjet');
  const mailjet = Mailjet.apiConnect(MJ_KEY, MJ_SECRET);
  const Attachments = await attachment(args.pdfPath, filename);
  await mailjet.post('send', { version: 'v3.1' }).request({
    Messages: [
      {
        From: { Email: FROM_EMAIL, Name: FROM_NAME },
        To: [{ Email: reg.email, Name: reg.fullName }],
        Subject: subject,
        HTMLPart: html,
        ...(Attachments ? { Attachments } : {}),
      },
    ],
  });
  return { sent: true, via: 'mailjet' };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)
  );
}
