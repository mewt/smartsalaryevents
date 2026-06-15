export const prerender = false;

import type { APIRoute } from 'astro';
import { isAdmin, ADMIN_COOKIE } from '../../middleware';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData();
  const token = String(form.get('token') ?? '');
  const nextRaw = String(form.get('next') ?? '/admin');
  // Only allow same-site relative redirects.
  const next = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/admin';

  if (!isAdmin(token)) {
    return redirect(`/admin/login?error=1&next=${encodeURIComponent(next)}`);
  }

  cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: import.meta.env.PROD,
    maxAge: 60 * 60 * 8, // 8 hours
  });
  return redirect(next);
};
