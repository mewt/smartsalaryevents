import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwind from '@astrojs/tailwind';

// MVP rendering strategy (PRD §3):
//   - Listing / detail / blog  → static by default (SSG)
//   - Registration / ticket / scan / admin / api → `export const prerender = false` (SSR)
// Static is the default in Astro; SSR routes opt out per-file.
export default defineConfig({
  site: process.env.SITE_URL || 'https://event.smartsalarypro.com',
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  integrations: [tailwind()],
  // Astro 5 validates the incoming Host (and X-Forwarded-Host) header for SSR.
  // Hosts not listed here are ignored and the request host falls back to
  // "localhost", which then fails the same-origin (CSRF) check on form POSTs.
  // List the production domain + local hosts; add staging domains as needed.
  security: {
    allowedDomains: [
      { hostname: 'event.smartsalarypro.com' },
      { hostname: 'localhost' },
      { hostname: '127.0.0.1' },
    ],
  },
  // i18n is handled via a [locale] dynamic segment + src/i18n/utils.ts so that a
  // single page source renders both /id/* and /en/* (SSG) with full control.
});
