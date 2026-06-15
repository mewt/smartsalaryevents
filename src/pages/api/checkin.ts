export const prerender = false;

import type { APIRoute } from 'astro';
import { findByUUID, markAttended } from '../../lib/store';

// QR check-in (PRD flow 5.3). Access is guarded by the admin session cookie in
// src/middleware.ts, so by the time we get here the caller is an authed admin.
// Body: { uuid }. Returns { status: 'ok' | 'duplicate' | 'invalid', ... }.
export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => ({}));
  const { uuid } = body as { uuid?: string };
  if (!uuid) return json({ status: 'invalid' }, 400);

  const existing = await findByUUID(uuid);
  if (!existing) return json({ status: 'invalid' });

  const alreadyCheckedIn = existing.attended;
  const reg = await markAttended(uuid);

  return json({
    status: alreadyCheckedIn ? 'duplicate' : 'ok',
    name: reg?.fullName,
    company: reg?.companyName,
    attendedAt: reg?.attendedAt,
  });
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
