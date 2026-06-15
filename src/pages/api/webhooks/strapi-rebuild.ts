export const prerender = false;

import type { APIRoute } from 'astro';

const SECRET = import.meta.env.STRAPI_WEBHOOK_SECRET || process.env.STRAPI_WEBHOOK_SECRET || '';

/**
 * Strapi publish webhook (PRD §6, flow 5.2). In production this triggers a
 * GitHub Actions rebuild of the SSG pages. Here it validates the shared secret
 * and acknowledges; wire the actual rebuild dispatch to your CI of choice.
 */
export const POST: APIRoute = async ({ request }) => {
  const provided = request.headers.get('x-webhook-secret');
  if (!SECRET || provided !== SECRET) {
    return new Response(JSON.stringify({ ok: false, error: 'unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  // TODO(deploy): dispatch GitHub Actions repository_dispatch to rebuild SSG.
  console.log('[webhook] strapi-rebuild accepted');
  return new Response(JSON.stringify({ ok: true, queued: true }), {
    status: 202,
    headers: { 'Content-Type': 'application/json' },
  });
};
