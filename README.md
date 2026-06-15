# event.smartsalarypro.com — MVP

Corporate event management platform for the SmartSalaryPro Marketing Team. Built with
**Astro 5** (static + SSR islands), **Tailwind CSS**, **Alpine.js**, bilingual (ID/EN).
Implements the **Phase 1 (P0)** features from `PRD-event-smartsalarypro-draft.md`.

## What's implemented (MVP)

| PRD Feature | Status | Where |
|---|---|---|
| Event listing (search + category filter) | ✅ | `src/pages/[locale]/index.astro` |
| Event detail (agenda, speakers, sticky register) | ✅ | `src/pages/[locale]/events/[slug].astro` |
| Registration form (SSR) | ✅ | `src/pages/[locale]/events/[slug]/register.astro` |
| Registration API (validation, dedup, capacity, honeypot, rate limit) | ✅ | `src/pages/api/register.ts` |
| Digital ticket — QR + PDF (Puppeteer) | ✅ | `src/lib/ticket.ts`, `src/pages/api/ticket/[uuid].ts` |
| On-screen / printable ticket viewer | ✅ | `src/pages/tickets/[uuid].astro` |
| Email confirmation + ticket (Mailjet) | ✅ | `src/lib/email.ts` |
| Success page (download / view / WhatsApp share) | ✅ | `.../success.astro` |
| Bilingual (ID default + EN) + language switcher | ✅ | `src/i18n/` |
| Blog integration (WordPress REST, Events category) | ✅ | `src/lib/wp.ts`, `src/pages/[locale]/blog/` |
| Attendee dashboard + CSV export | ✅ | `src/pages/admin/`, `src/pages/api/export/[slug].ts` |
| QR attendance scanner (P1) | ✅ | `src/pages/scan.astro`, `src/pages/api/checkin.ts` |
| Rebuild webhooks (Strapi / WP) | ✅ (stubs, secret-validated) | `src/pages/api/webhooks/` |

**Deferred (Phase 2, per PRD):** payments (Midtrans), My Tickets page, analytics, SSO, waitlist, reminder emails.

## How the MVP differs from the production target

The PRD targets a VPS running **Strapi v5 + PostgreSQL + Mailjet + Puppeteer**. Those are
external services that aren't provisioned here, so the MVP runs **standalone** with clean
adapter seams — set the env vars and it switches to the real backend with no app changes:

- **Events/Speakers** — `src/lib/data.ts`. With `PUBLIC_STRAPI_URL` set, fetches published
  events from Strapi v5; otherwise serves `src/content/events.json` (3 bilingual sample events).
- **Registrations** — `src/lib/store.ts`. File-backed JSON at `data/registrations.json`.
  Swap this one module for `POST {STRAPI_URL}/api/registrations` to use PostgreSQL via Strapi.
- **Email** — `src/lib/email.ts`. With Mailjet keys set, sends via Mailjet; otherwise writes
  the rendered email to `data/outbox/*.html` so the flow is testable offline.
- **PDF ticket** — `src/lib/ticket.ts`. Generates an A5-landscape PDF via Puppeteer when
  Chromium is available; otherwise the API redirects to the on-screen printable ticket.
  To enable PDFs locally: `npx puppeteer browsers install chrome`.
- **i18n** — uses a `[locale]` route segment + `src/i18n/utils.ts` (instead of `astro-i18next`)
  so one page source renders both `/id/*` and `/en/*` as SSG with full control.

## Getting started

```bash
cp .env.example .env        # fill in Strapi / Mailjet / WP values when ready
npm install                 # PUPPETEER_SKIP_DOWNLOAD=true npm install to skip Chromium
npm run dev                 # http://localhost:4321  (root redirects to /id/)
```

Production:

```bash
npm run build
HOST=0.0.0.0 PORT=4321 node ./dist/server/entry.mjs   # behind Nginx + PM2
```

### Admin / scanner access (MVP)

Go to **`/admin`** → you'll be redirected to a **login page** (`/admin/login`). Enter the
admin password and you're in — the session is kept in an `HttpOnly` cookie (8h), so you can
move between the dashboard, attendee lists, CSV export, and the `/scan` check-in scanner with
no tokens in the URL. A **Logout** button is in the top bar.

- **Password** = the `ADMIN_TOKEN` env var (default `changeme-admin-token` — change it in `.env`).
- All admin routes (`/admin/*`, `/scan`, `/api/checkin`, `/api/export/*`) are guarded by
  `src/middleware.ts`; unauthenticated page requests redirect to login, API requests get 401.
- QR scanner uses the browser `BarcodeDetector` API (Chrome / Android).

This is MVP-grade single-password auth — replace with Strapi admin auth (and the PRD's
Super Admin / Marketing Admin roles) before production.

## ⚠️ Deployment gotcha — `security.allowedDomains`

Astro 5 validates the incoming `Host`/`X-Forwarded-Host` header on SSR requests. Any host
**not** listed in `security.allowedDomains` (`astro.config.mjs`) is ignored and the request
host falls back to `localhost` — which then fails the same-origin (CSRF) check and returns
**403 on every form POST** (registration, etc.). The production domain and local hosts are
already listed; **add any new domain (staging, preview) there** or form submissions will 403.

## Project structure

```
src/
  i18n/            id.json · en.json · utils.ts (t(), locale helpers)
  lib/             data · store · ticket · email · wp · format · validation · types
  content/         events.json (sample data — replaced by Strapi)
  components/      Nav · Footer · LanguageSwitcher · EventCard · SpeakerCard
  layouts/         Base.astro
  pages/
    [locale]/      index · events/[slug] · events/[slug]/register · /success · blog/*
    tickets/[uuid] ticket viewer (SSR)
    scan.astro     QR check-in (SSR, admin)
    admin/         dashboard + per-event attendees (SSR, admin)
    api/           register · ticket/[uuid] · checkin · export/[slug] · webhooks/*
public/images/     placeholder SVG banners + speaker avatars
data/              runtime: registrations.json, tickets/, outbox/ (gitignored)
```
