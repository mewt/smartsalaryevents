export const prerender = false;

import type { APIRoute } from 'astro';
import { promises as fs } from 'node:fs';
import { findByUUID } from '../../../lib/store';
import { getEventBySlug } from '../../../lib/data';
import { generateTicketPdf, ticketPdfPath } from '../../../lib/ticket';

// Serve the ticket PDF for a UUID. Generates on demand if not yet stored.
// If Puppeteer/Chromium is unavailable, redirects to the on-screen ticket viewer.
export const GET: APIRoute = async ({ params }) => {
  const uuid = params.uuid!;
  const reg = await findByUUID(uuid);
  if (!reg) return new Response('Ticket not found', { status: 404 });
  const event = await getEventBySlug(reg.eventSlug);
  if (!event) return new Response('Event not found', { status: 404 });

  let path = ticketPdfPath(event.slug, uuid);
  let buf: Buffer | null = null;
  try {
    buf = await fs.readFile(path);
  } catch {
    const generated = await generateTicketPdf(reg, event, reg.locale);
    if (generated) {
      try {
        buf = await fs.readFile(generated);
      } catch {
        buf = null;
      }
    }
  }

  if (!buf) {
    // Fallback: no PDF engine — send the user to the printable on-screen ticket.
    return new Response(null, { status: 302, headers: { Location: `/tickets/${uuid}` } });
  }

  return new Response(buf, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="ticket-${uuid.slice(0, 8)}.pdf"`,
      'Cache-Control': 'private, max-age=3600',
    },
  });
};
