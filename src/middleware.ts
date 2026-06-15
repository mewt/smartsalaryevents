import { defineMiddleware } from 'astro:middleware';

const ADMIN_TOKEN = import.meta.env.ADMIN_TOKEN || process.env.ADMIN_TOKEN || 'changeme-admin-token';
export const ADMIN_COOKIE = 'ssp_admin';

// Everything an admin needs is behind one session cookie. No tokens in URLs.
const PROTECTED = [/^\/admin(\/|$)/, /^\/scan(\/|$)/, /^\/api\/checkin/, /^\/api\/export\//];

// Public escape hatches (the login page + its handlers).
const OPEN = ['/admin/login', '/api/admin-login', '/api/admin-logout'];

export function isAdmin(token: string | undefined): boolean {
  return !!token && token === ADMIN_TOKEN;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, cookies, redirect } = context;
  const path = url.pathname;

  if (OPEN.includes(path)) return next();
  if (!PROTECTED.some((re) => re.test(path))) return next();

  if (isAdmin(cookies.get(ADMIN_COOKIE)?.value)) return next();

  // Not logged in: APIs get 401, pages bounce to the login screen.
  if (path.startsWith('/api/')) {
    return new Response(JSON.stringify({ status: 'unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return redirect(`/admin/login?next=${encodeURIComponent(path + url.search)}`);
});
