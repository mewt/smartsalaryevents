export const prerender = false;

import type { APIRoute } from 'astro';
import { ADMIN_COOKIE } from '../../middleware';

export const GET: APIRoute = async ({ cookies, redirect }) => {
  cookies.delete(ADMIN_COOKIE, { path: '/' });
  return redirect('/admin/login');
};
