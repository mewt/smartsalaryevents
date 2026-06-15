export const prerender = false;

import type { APIRoute } from 'astro';
import { v4 as uuidv4 } from 'uuid';
import { registrationSchema } from '../../lib/validation';
import { getEventBySlug } from '../../lib/data';
import { findRegistration, createRegistration, countByEvent } from '../../lib/store';
import { normalizePhone } from '../../lib/format';
import { generateTicketPdf } from '../../lib/ticket';
import { sendConfirmation } from '../../lib/email';
import type { Registration } from '../../lib/types';

// Naive in-memory rate limit: 5 registrations / IP / hour (PRD §12).
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 5;
}

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  const form = await request.formData();
  const raw = Object.fromEntries(form.entries());
  const parsed = registrationSchema.safeParse(raw);

  const localeGuess = (raw.locale === 'en' ? 'en' : 'id') as 'id' | 'en';
  const slugGuess = String(raw.eventSlug ?? '');
  const backToForm = (errKey: string) =>
    redirect(`/${localeGuess}/events/${slugGuess}/register?error=${encodeURIComponent(errKey)}`);

  if (!parsed.success) {
    const first = parsed.error.issues[0];
    // Honeypot triggered (website must be empty) → treat as spam, send home silently.
    if (first?.path[0] === 'website') return redirect(`/${localeGuess}/`);
    return backToForm(first?.message ?? 'form.error.generic');
  }

  const data = parsed.data;

  if (rateLimited(clientAddress ?? 'unknown')) {
    return backToForm('form.error.generic');
  }

  const event = await getEventBySlug(data.eventSlug);
  if (!event) return redirect(`/${data.locale}/`);

  // Deduplicate by email + event (PRD flow 5.1).
  const existing = await findRegistration(data.eventSlug, data.email);
  if (existing) {
    return redirect(
      `/${data.locale}/events/${data.eventSlug}/success?uuid=${existing.ticketUUID}&existing=1`
    );
  }

  // Capacity check (0 = unlimited).
  if (event.capacity > 0) {
    const count = await countByEvent(data.eventSlug);
    if (count >= event.capacity) {
      return backToForm('detail.full');
    }
  }

  const ticketUUID = uuidv4();
  const reg: Registration = {
    ticketUUID,
    eventSlug: data.eventSlug,
    fullName: data.fullName,
    email: data.email,
    phone: data.phone ? normalizePhone(data.phone) : '',
    companyName: data.companyName,
    jobTitle: data.jobTitle,
    locale: data.locale,
    registeredAt: new Date().toISOString(),
    paymentStatus: 'free',
    ticketUrl: `/tickets/${ticketUUID}`,
    attended: false,
  };

  await createRegistration(reg);

  // Generate PDF (graceful if Puppeteer unavailable) then email confirmation.
  const pdfPath = await generateTicketPdf(reg, event, data.locale);
  if (pdfPath) reg.ticketUrl = pdfPath;
  try {
    await sendConfirmation({ reg, event, locale: data.locale, pdfPath });
  } catch (err) {
    console.error('[register] email failed (registration still saved):', err);
  }

  return redirect(`/${data.locale}/events/${data.eventSlug}/success?uuid=${ticketUUID}`);
};
