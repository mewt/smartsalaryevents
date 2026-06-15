export const prerender = false;

import type { APIRoute } from 'astro';
import { listByEvent } from '../../../lib/store';

// Attendee CSV export (PRD §4 — Attendee Dashboard).
// Access is guarded by the admin session cookie in src/middleware.ts.
export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug!;
  const regs = await listByEvent(slug);

  const headers = [
    'Ticket UUID', 'Full Name', 'Email', 'Phone', 'Company', 'Job Title',
    'Locale', 'Registered At', 'Attended', 'Attended At',
  ];
  const lines = [headers.join(',')];
  for (const r of regs) {
    lines.push(
      [
        r.ticketUUID, r.fullName, r.email, r.phone ?? '', r.companyName ?? '',
        r.jobTitle ?? '', r.locale, r.registeredAt, r.attended ? 'yes' : 'no', r.attendedAt ?? '',
      ]
        .map(csvCell)
        .join(',')
    );
  }
  const csv = lines.join('\r\n');

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="attendees-${slug}.csv"`,
    },
  });
};

function csvCell(value: string): string {
  const needsQuote = /[",\r\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuote ? `"${escaped}"` : escaped;
}
