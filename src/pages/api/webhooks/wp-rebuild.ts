export const prerender = false;

import type { APIRoute } from 'astro';

const SECRET = import.meta.env.WP_REBUILD_SECRET || process.env.WP_REBUILD_SECRET || '';

/**
 * WordPress "Events" post webhook (PRD §8, flow 5.4). Fired by the WP Webhooks
 * plugin when an Events-category post is published. Validates the shared secret
 * and acknowledges; wire the rebuild dispatch to your CI.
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
  console.log('[webhook] wp-rebuild accepted');
  return new Response(JSON.stringify({ ok: true, queued: true }), {
    status: 202,
    headers: { 'Content-Type': 'application/json' },
  });
};
