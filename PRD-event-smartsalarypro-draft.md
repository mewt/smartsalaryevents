# Product Requirements Document
## event.smartsalarypro.com — Corporate Event Management Platform

| | |
|---|---|
| **Version** | 3.0 |
| **Date** | June 2026 |
| **Status** | Draft — Pending Stakeholder Review |
| **Operator** | SmartSalaryPro Marketing Team |
| **Website** | https://event.smartsalarypro.com |
| **Main Product** | https://smartsalarypro.com |
| **Blog** | https://blog.smartsalarypro.com |

---

## UX & Design References

Inspiration for layout, UX patterns, and feature benchmarks. We adapt — not copy — to fit SmartSalaryPro's B2B brand.

| Site | URL | What We Borrow |
|---|---|---|
| Eventbrite | https://www.eventbrite.com | Event card grid, registration flow, ticket PDF layout |
| Hopin | https://hopin.com | Event detail page, speaker cards, agenda section |
| Lu.ma | https://lu.ma | Minimal registration form, RSVP UX, success page |
| Meetup | https://www.meetup.com | Event discovery, category filter, browse experience |

---

## 1. Overview

### 1.1 Product Summary

`event.smartsalarypro.com` is a corporate event management platform operated by the **SmartSalaryPro Marketing Team**. It serves as the central hub for publishing and promoting corporate events — webinars, workshops, networking sessions, and seminars. External guests and clients can discover events, register, and receive a printable digital ticket through a self-service, bilingual (Indonesian + English), mobile-first interface.

The platform also surfaces blog posts from `blog.smartsalarypro.com` tagged under the **Events** category via WordPress REST API — keeping content in one source of truth.

### 1.2 Problem Statement

The Marketing Team currently manages corporate events through fragmented tools, resulting in:

- No centralized event hub under the SmartSalaryPro brand
- Inconsistent attendee data and poor attendance tracking
- No digital ticket system — confirmation done ad-hoc via email
- No self-service registration for external clients and guests
- Blog content about events lives separately with no connection to the event platform

### 1.3 Goals

- Single platform for Marketing Team to create, manage, and publish events
- Self-service registration and digital ticket delivery for external guests
- Bilingual guest-facing experience (Indonesian default, English available)
- Blog posts from WordPress "Events" category surfaced automatically on the platform
- Mobile-first, fast-loading experience on all devices

### 1.4 Non-Goals (MVP Scope)

- Payment gateway — deferred to Phase 2 (Midtrans / Xendit)
- Native mobile app
- Live streaming infrastructure
- SSO with SmartSalaryPro HRIS — Phase 2
- More than 2 languages

---

## 2. User Roles

| Role | Who | Actions |
|---|---|---|
| Super Admin | SmartSalaryPro internal team | Full access — all events, users, settings |
| Marketing Admin | SmartSalaryPro Marketing Team | Create / edit / publish events, manage attendees, export data |
| Guest (Attendee) | External clients, prospects, invited guests | Browse events, register, download & print digital ticket |

### Personas

**Dina — Marketing Admin**
- Marketing Executive at SmartSalaryPro
- Needs to publish a webinar in under 15 minutes, track registrants, export attendee list for follow-up
- Pain: manual RSVP via WhatsApp, no ticket system, can't measure attendance vs. registration

**Budi — External Guest**
- HR Director at a mid-size Jakarta company
- Registers for a SmartSalaryPro webinar, needs a ticket to reference at entry
- Pain: registration forms that don't confirm, no ticket to bring

---

## 3. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | Astro 4.x | SSG/SSR, island architecture, page routing |
| i18n | Astro i18n + astro-i18next | Route-based locale switching (`/id/`, `/en/`) |
| UI Interactivity | Alpine.js | Modals, form validation, dynamic UI islands |
| Styling | Tailwind CSS | Mobile-first responsive design |
| CMS / API | Strapi v5 (Headless) | Event content management, REST API |
| Blog Content | WordPress REST API | Fetches posts from `blog.smartsalarypro.com` filtered by Events category |
| Database | PostgreSQL | Events, registrations, tickets |
| Email | Mailjet | Confirmation emails + ticket delivery |
| PDF Tickets | Puppeteer | Server-side ticket PDF generation |
| QR Codes | qrcode (npm) | Unique QR per ticket |
| Hosting | VPS — Nginx + PM2 | Astro + Strapi + PostgreSQL on one server |
| CI/CD | GitHub Actions (SSH) | Auto-deploy on push to `main` |
| Payments | Deferred to Phase 2 | Midtrans / Xendit — not in MVP |

**Why Astro:** Island architecture delivers static HTML by default — Alpine.js hydrates only interactive components. For a content-heavy event platform this means significantly smaller JS payloads and faster load times than Next.js.

### Rendering Strategy

| Page | Mode | Reason |
|---|---|---|
| Event listing | SSG | Rebuilt via Strapi webhook on publish |
| Blog section | SSG | Rebuilt via WP webhook on new "Events" post |
| Event detail | SSG + ISR | Re-generated on event update |
| Registration form | SSR | Dynamic, needs server context |
| Ticket viewer | SSR | Unique per UUID |
| Admin dashboard | SSR | Protected, real-time data |
| My Tickets (Phase 2) | SSR | Guest-specific, behind token |

---

## 4. Feature Requirements

### MVP (Phase 1)

| Feature | Description | Priority |
|---|---|---|
| Event Listing Page | Public card grid with search and category filter | P0 |
| Event Detail Page | Full event info, agenda, speakers, registration CTA | P0 |
| Registration Form | Self-registration — name, email, phone, company, job title | P0 |
| Digital Ticket (PDF) | Auto-generated on registration — includes QR code | P0 |
| Email Confirmation | Confirmation + ticket attachment via Mailjet | P0 |
| Marketing Admin CMS | Create / edit / publish events via Strapi admin | P0 |
| Attendee Dashboard | Per-event registrant list, CSV export | P0 |
| Multilanguage (ID + EN) | All guest pages in Indonesian and English; language switcher in nav | P0 |
| Blog Integration | Posts from `blog.smartsalarypro.com` "Events" category shown on platform | P0 |
| QR Attendance Scanner | Mobile web scanner for event check-in | P1 |
| Waitlist | Auto-waitlist when capacity is full | P1 |
| Reminder Emails | Auto 48hr + 2hr pre-event reminders via Mailjet | P1 |

### Phase 2 (Post-MVP)

| Feature | Description |
|---|---|
| Paid Event Support | Midtrans SNAP integration |
| Payment Status Tracking | Webhook-based ticket release on payment |
| My Tickets Page | Guest-accessible ticket history |
| Analytics Dashboard | Registration trends, fill rate, source tracking |
| SSO with SmartSalaryPro | Login with HRIS account |

---

## 5. Flowcharts

### 5.1 Guest Registration Flow

```mermaid
flowchart TD
    A([Guest visits event.smartsalarypro.com]) --> B[Event Listing Page]
    B --> C[Selects event card]
    C --> D[Event Detail Page]
    D --> E[Clicks Register Now]
    E --> F[Registration Form\nName · Email · Phone · Company · Job Title]
    F --> G{Form valid?}
    G -- No --> H[Show field errors]
    H --> F
    G -- Yes --> I{Already registered?\nSame email + event}
    I -- Yes --> J[Show: Already Registered\n+ Resend Ticket option]
    I -- No --> K[Write Registration to Strapi]
    K --> L[Generate PDF Ticket\nPuppeteer + QR Code]
    L --> M[Store PDF on VPS]
    M --> N[Send Confirmation Email\nvia Mailjet — ticket attached]
    N --> O[Success Page\nDownload Ticket button + email notice]
    O --> P([Guest downloads / prints ticket])
```

---

### 5.2 Marketing Admin — Event Publishing Flow

```mermaid
flowchart TD
    A([Marketing Admin logs into Strapi]) --> B[Create New Event\ntitle · date · location · banner\ndescription · agenda · speakers\ncapacity · category]
    B --> C[Save as Draft]
    C --> D{Preview needed?}
    D -- Yes --> E[Preview mode in Astro]
    E --> F{Ready to publish?}
    D -- No --> F
    F -- No --> B
    F -- Yes --> G[Set status → Published]
    G --> H[Strapi lifecycle hook fires]
    H --> I[Astro rebuild webhook triggered\nGitHub Actions]
    I --> J[Static pages rebuilt ~30s]
    J --> K([Event live on listing page])
    K --> L[Attendee Dashboard updated\nMarketing Admin can track registrants]
```

---

### 5.3 QR Attendance Check-in Flow

```mermaid
flowchart TD
    A([Staff opens /scan on mobile\nMarketing Admin login required]) --> B[Camera opens — full screen QR view]
    B --> C[Attendee presents ticket\nprinted or on phone screen]
    C --> D[Staff scans QR code]
    D --> E{UUID valid?}
    E -- No --> F[Red overlay: Invalid Ticket]
    F --> B
    E -- Yes --> G{Already checked in?}
    G -- Yes --> H[Orange overlay: Already Checked In\n+ attendee name + prior check-in time]
    H --> B
    G -- No --> I[Mark attended = true\nattendedAt = now in Strapi]
    I --> J([Green overlay: Welcome, Name!\nCompany · Check-in time])
    J --> B
```

---

### 5.4 Blog Integration Flow

```mermaid
flowchart TD
    A([Marketing Team publishes post\non blog.smartsalarypro.com]) --> B{Post category\n= Events?}
    B -- No --> C([Post stays on blog only\nnot surfaced on event site])
    B -- Yes --> D[WP Webhooks plugin fires\nPOST to Astro rebuild endpoint]
    D --> E[GitHub Actions: rebuild Astro SSG]
    E --> F[Astro fetches WP REST API\nGET /wp-json/wp/v2/posts\n?categories=EVENTS_ID&_embed=true]
    F --> G[Blog section rebuilt with new post]
    G --> H([Post visible on event.smartsalarypro.com/blog])
```

---

### 5.5 System Data Flow

```mermaid
flowchart LR
    subgraph Sources
        S1[Strapi CMS\nMarketing Admin]
        S2[WordPress\nblog.smartsalarypro.com]
    end

    subgraph Astro Build
        B1[SSG Pages\nEvent listing · Detail · Blog]
        B2[SSR Routes\nRegister · Ticket · Scan · Dashboard]
    end

    subgraph Services
        SV1[Mailjet\nEmail]
        SV2[Puppeteer\nPDF Ticket]
        SV3[PostgreSQL\nvia Strapi]
    end

    S1 -- REST API + webhook --> B1
    S2 -- WP REST API /events category --> B1
    B2 -- Write registration --> SV3
    B2 -- Generate ticket --> SV2
    B2 -- Send confirmation --> SV1
    SV2 -- Store PDF --> B2
    Nginx --> B1
    Nginx --> B2
```

---

## 6. Page & URL Structure

| URL | Page |
|---|---|
| `/` | Redirects to `/id/` (default locale) |
| `/id/` · `/en/` | Event listing — public homepage |
| `/id/events/[slug]` · `/en/events/[slug]` | Event detail page |
| `/id/events/[slug]/register` · `/en/events/[slug]/register` | Registration form |
| `/id/events/[slug]/success` · `/en/events/[slug]/success` | Success page + ticket download |
| `/id/blog` · `/en/blog` | Blog posts from WP "Events" category |
| `/id/blog/[slug]` · `/en/blog/[slug]` | Individual blog post |
| `/tickets/[uuid]` | Ticket viewer — locale-aware, UUID-secured |
| `/scan` | QR attendance scanner (Marketing Admin only) |
| `/my-tickets` | Guest ticket history (Phase 2) |
| `/api/register` | Registration form POST handler |
| `/api/ticket/[uuid]` | Serve ticket PDF |
| `/api/webhooks/strapi-rebuild` | Trigger rebuild on Strapi publish |
| `/api/webhooks/wp-rebuild` | Trigger rebuild on new WP Events post |
| `/api/webhooks/midtrans` | Payment webhook (Phase 2) |

---

## 7. Multilanguage (i18n)

### Locales

| Locale | Code | Default |
|---|---|---|
| Indonesian | `id` | ✅ Yes |
| English | `en` | No |

### Implementation

- Route-based: `/id/...` and `/en/...` via Astro i18n
- Root `/` redirects to `/id/`
- Translation strings in `src/i18n/id.json` and `src/i18n/en.json`
- Language switcher in nav (🇮🇩 Indonesia · 🇬🇧 English) — preserves current path on switch
- Locale persisted in `localStorage` as hint; explicit URL always wins
- Confirmation email and PDF ticket generated in the language the guest registered in (stored as `locale` field on Registration)

### What Gets Translated

| Scope | Translated |
|---|---|
| Nav, UI labels, buttons | ✅ |
| Registration form labels + errors | ✅ |
| Success page copy | ✅ |
| Ticket viewer page | ✅ |
| Confirmation email body | ✅ (sent in guest's locale) |
| PDF ticket labels | ✅ |
| Event title + description (Strapi) | ✅ — dual fields: `title_id` / `title_en` |
| Agenda topics (Strapi) | ✅ — `topic_id` / `topic_en` |
| Speaker bio (Strapi) | ✅ — `bio_id` / `bio_en` |
| Blog posts (WordPress) | Content as-is from WP author — no auto-translation |
| Strapi admin UI | ❌ English only |
| Error pages (404, 500) | ✅ |

### Fallback Rule

If `_en` field is empty in Strapi, Astro falls back to `_id`. This means content can go live in Indonesian first and English can be filled in later.

---

## 8. Blog Integration (WordPress REST API)

### How It Works

WordPress exposes a public REST API at `blog.smartsalarypro.com/wp-json/wp/v2/`. Astro consumes this at build time to render the blog section — no separate CMS needed.

### Category Filter

Find the "Events" category ID once:
```
GET blog.smartsalarypro.com/wp-json/wp/v2/categories?slug=events
→ returns { "id": 12, "name": "Events" }
```

All post fetches then filter by that ID:
```
GET blog.smartsalarypro.com/wp-json/wp/v2/posts
  ?categories=12
  &per_page=10
  &_embed=true
  &orderby=date
  &order=desc
```

`_embed=true` pulls featured image and author in one request.

### Environment Variables

```
WP_BLOG_URL=https://blog.smartsalarypro.com
WP_EVENTS_CATEGORY_ID=12
```

Category ID stored as env var — if WordPress recreates the category, update one value.

### Rebuild Trigger

Marketing Team publishes a post under "Events" on WordPress → WP Webhooks plugin fires `POST /api/webhooks/wp-rebuild` on the event site → GitHub Actions rebuild → new post appears within ~30 seconds.

### Content Rendering

WP REST API returns raw HTML from the block editor. Astro renders with `set:html`. WordPress theme CSS is **not** imported — styles are applied via the event site's Tailwind classes only.

### What Shows on event.smartsalarypro.com

Only posts with the "Events" category ID. Posts under "Company News", "Product Updates", or any other WP category are completely invisible to this platform.

---

## 9. Data Model (Strapi Content Types)

### Event

| Field | Type | Notes |
|---|---|---|
| title_id | String (required) | Event name — Indonesian |
| title_en | String | Event name — English (falls back to title_id) |
| slug | UID (auto from title_id) | URL-safe |
| status | Enum: draft, published, cancelled | Controls public visibility |
| startDateTime | DateTime (required) | WIB timezone |
| endDateTime | DateTime | |
| locationType | Enum: physical, virtual, hybrid | |
| venueAddress | Text | Physical / hybrid events |
| virtualLink | String | Hidden until registered |
| bannerImage | Media | Listing card + ticket header |
| description_id | Rich Text | Full description — Indonesian |
| description_en | Rich Text | Full description — English |
| agenda | Component (repeatable) | topic_id, topic_en, time, speaker |
| speakers | Relation → Speaker | Many-to-many |
| capacity | Integer | 0 = unlimited |
| registrationDeadline | DateTime | |
| price | Decimal (default 0) | Reserved — all MVP events are free |
| category | Enum: webinar, workshop, networking, seminar, other | |
| tags | JSON array | For filtering |

### Registration

| Field | Type | Notes |
|---|---|---|
| ticketUUID | UUID (auto) | Ticket lookup key + QR data |
| event | Relation → Event | |
| fullName | String (required) | |
| email | Email (required) | |
| phone | String | +62 normalized |
| companyName | String | |
| jobTitle | String | |
| locale | Enum: id, en (default: id) | Language guest registered in |
| registeredAt | DateTime (auto) | |
| paymentStatus | Enum: free | MVP only — Phase 2 adds pending/paid/failed |
| ticketUrl | String | Path to generated PDF |
| attended | Boolean (default false) | Set true on QR scan |
| attendedAt | DateTime | Check-in timestamp |

### Speaker

| Field | Type | Notes |
|---|---|---|
| name | String (required) | |
| title | String | Job title |
| company | String | |
| bio_id | Text | Bio — Indonesian |
| bio_en | Text | Bio — English (falls back to bio_id) |
| photo | Media | Headshot |
| linkedIn | String | Optional |

---

## 10. Digital Ticket Specification

### Technical

- Server-side generation via Astro API route using Puppeteer
- Template: HTML + Tailwind CSS → Puppeteer renders → PDF export
- Size: A5 landscape (210mm × 148mm)
- QR code: `qrcode` npm package — encodes full ticket UUID
- Stored: `/uploads/tickets/{event-slug}/{uuid}.pdf`
- Accessible: `/tickets/{uuid}` — UUID-secured, non-guessable

### Layout

```
┌──────────────────────────────────────────────────────────────┐
│  [SSP Logo]           EVENT NAME (Large, Bold)               │
│  ──────────────────────────────────────────────  [QR CODE]  │
│  📅 Tanggal / Date (WIB)     📍 Lokasi / Venue               │
│  ──────────────────────────────────────────────             │
│  Peserta / Attendee: FULL NAME              #UUID (short)   │
│  Perusahaan / Company: COMPANY NAME                         │
│  ────────────────────────────────────────────────────────── │
│  event.smartsalarypro.com              smartsalarypro.com   │
└──────────────────────────────────────────────────────────────┘
```

Brand blue `#1B4FBD` header · White body · Light gray footer
Labels bilingual (Indonesian / English) · QR min 2cm × 2cm · Print-safe

### Content Fields

| Field | Source |
|---|---|
| Event Name | `registration.event.title_id` or `title_en` (by locale) |
| Date | `registration.event.startDateTime` — DD MMMM YYYY, HH:mm WIB |
| Venue | `venueAddress` or "Online Event / Acara Online" |
| Attendee Name | `registration.fullName` |
| Company | `registration.companyName` |
| Ticket No. | `registration.ticketUUID` (first 8 chars shown; full UUID in QR) |
| QR Data | `registration.ticketUUID` (full UUID) |
| Footer | `event.smartsalarypro.com` · `smartsalarypro.com` |

---

## 11. Mobile-Friendly Requirements

### Principle

Mobile-first. All pages functional at 375px (iPhone SE baseline). Desktop is an enhancement, not the baseline.

### Breakpoints

| Breakpoint | Width | Layout |
|---|---|---|
| Default | < 640px | Single column, full-width cards, hamburger nav |
| sm | ≥ 640px | 2-column event grid |
| md | ≥ 768px | 3-column grid, inline form |
| lg | ≥ 1024px | Full desktop with hero banner |
| xl | ≥ 1280px | Max-width container, centered |

### Per-Page Mobile Requirements

| Page | Requirement |
|---|---|
| Event Listing | Single-column cards; filter as bottom sheet; 48px min tap area |
| Event Detail | Full-width hero; horizontal speaker scroll; sticky Register button at bottom |
| Registration Form | Full-width inputs; `type="tel"` numeric keyboard; scroll to first error |
| Success Page | Full-width Download Ticket button; WhatsApp share prominent |
| Ticket Viewer | QR min 200px × 200px on screen; Print + Save PDF accessible |
| QR Scanner | Full-screen camera view; check-in result as full-screen overlay |
| Admin Dashboard | Horizontally scrollable table; full-width search; CSV export reachable |

### Performance Targets

| Metric | Target |
|---|---|
| LCP (listing page) | < 2.5s on 4G |
| CLS | < 0.1 |
| JS payload | < 50KB gzipped |
| Lighthouse Mobile | ≥ 90 Performance · ≥ 90 Accessibility |

---

## 12. Security

- HTTPS via Let's Encrypt (Nginx) — all HTTP redirected
- Ticket URLs: UUID v4 — non-sequential, non-guessable
- WP REST API: read-only GET — no auth needed for public posts
- Strapi admin: IP allowlist recommended for production
- Registration: honeypot field + rate limiting (5 / IP / hour)
- Attendee data: PostgreSQL on private VPS; shared only with Mailjet
- Rebuild webhooks: validated via shared secret header
- PDPA-ready: privacy notice on registration form; data deletion on request

---

## 13. Development Timeline

| Sprint | Duration | Deliverables |
|---|---|---|
| Sprint 0 — Setup | Week 1 | Repo, VPS, Nginx, Astro + Strapi scaffold, GitHub Actions |
| Sprint 1 — Content | Week 2–3 | Strapi content types (bilingual), event listing + detail pages (SSG) |
| Sprint 2 — i18n | Week 3 | Astro i18n routing, translation files, language switcher |
| Sprint 3 — Registration | Week 4 | Registration form, API route, write to Strapi, success page |
| Sprint 4 — Tickets | Week 5 | Puppeteer PDF, QR code, /tickets/[uuid], Mailjet email (bilingual) |
| Sprint 5 — Blog | Week 5 | WordPress REST API integration, blog listing + post pages |
| Sprint 6 — Admin | Week 6 | Attendee dashboard, CSV export, ticket resend |
| Sprint 7 — QA & Launch | Week 7–8 | Device testing, load test, staging → production |
| Phase 2 | Post-MVP | Midtrans payments, My Tickets, Analytics, SSO |

---

## 14. Success Metrics

| Metric | Target (3 months post-launch) | Measured By |
|---|---|---|
| Registrations per event | ≥ 50 per webinar | Strapi count |
| Ticket download rate | ≥ 80% of registrants | PDF serve logs |
| Registration completion | ≥ 70% form-start → submitted | Form analytics |
| LCP — listing page | < 2.5s on 4G | Lighthouse |
| Email delivery rate | ≥ 98% | Mailjet dashboard |
| Time to publish event | < 15 minutes | Internal survey |
| QR scan success rate | ≥ 95% | Scanner logs |
| Blog posts surfaced | 100% of WP Events posts appear within 60s | Manual check |

---

## 15. Open Questions

| # | Question | Owner |
|---|---|---|
| 1 | Tickets auto-issued on registration, or require Marketing Admin approval? | Marketing Team |
| 2 | Virtual event link shown before registration (teaser) or only after? | Marketing Team |
| 3 | Group registration: one form registers N attendees, generates N tickets? | Marketing Team |
| 4 | Ticket resend: guest self-serve by email, or Marketing Admin only? | Marketing Team |
| 5 | Blog posts on event site — full post or excerpt + link back to blog? | Marketing Team |
| 6 | Blog post language handling — show as-is from WordPress, or require bilingual posts? | Marketing Team |
| 7 | Strapi admin URL: port 1337 direct, or proxied behind `/cms`? | DevOps |
| 8 | Media storage: local VPS `/uploads` or Cloudflare R2? | DevOps |
| 9 | Cancelled / expired events — stay visible as archived or hidden? | Marketing Team |
| 10 | Which Midtrans payment methods to support? (Phase 2 decision) | Finance/Ops |

---

## 16. Appendix

### Environment Variables

| Variable | Purpose |
|---|---|
| `PUBLIC_STRAPI_URL` | Strapi API base URL |
| `STRAPI_API_TOKEN` | Read-only token for Astro → Strapi |
| `STRAPI_WEBHOOK_SECRET` | Validates Strapi rebuild webhook |
| `WP_BLOG_URL` | `https://blog.smartsalarypro.com` |
| `WP_EVENTS_CATEGORY_ID` | WordPress "Events" category numeric ID |
| `WP_REBUILD_SECRET` | Validates WP webhook rebuild trigger |
| `MAILJET_API_KEY` | Mailjet API key |
| `MAILJET_SECRET_KEY` | Mailjet secret |
| `TICKET_STORAGE_PATH` | Local path for generated ticket PDFs |
| `SITE_URL` | `https://event.smartsalarypro.com` |
| `DEFAULT_LOCALE` | `id` |
| `MIDTRANS_SERVER_KEY` | Reserved — Phase 2 only |
| `MIDTRANS_CLIENT_KEY` | Reserved — Phase 2 only |

### Key npm Packages

| Package | Purpose |
|---|---|
| `astro` | Core framework |
| `@astrojs/node` | Node.js SSR adapter |
| `@astrojs/tailwind` | Tailwind integration |
| `astro-i18next` | i18n routing + `t()` translation |
| `alpinejs` | Interactive islands |
| `puppeteer` | PDF ticket generation |
| `qrcode` | QR code generation |
| `node-mailjet` | Email SDK |
| `uuid` | UUID v4 for ticket IDs |
| `zod` | API input validation |
| `midtrans-client` | Phase 2 only |

---

*event.smartsalarypro.com — PRD v3.0 · SmartSalaryPro Marketing Team · June 2026*
