import type { EventRecord } from './types';
import sampleEvents from '../content/events.json';

/**
 * Event data adapter.
 *
 * MVP behaviour:
 *  - If PUBLIC_STRAPI_URL is set, fetch published events from Strapi v5 REST API.
 *  - Otherwise, serve local sample content from src/content/events.json.
 *
 * The Strapi shape is normalised to EventRecord here, so the rest of the app
 * never depends on which source is active.
 */

const STRAPI_URL = import.meta.env.PUBLIC_STRAPI_URL || process.env.PUBLIC_STRAPI_URL || '';
const STRAPI_TOKEN = import.meta.env.STRAPI_API_TOKEN || process.env.STRAPI_API_TOKEN || '';

function fromSample(): EventRecord[] {
  return (sampleEvents as EventRecord[]).filter((e) => e.status === 'published');
}

async function fromStrapi(): Promise<EventRecord[]> {
  const url = `${STRAPI_URL}/api/events?filters[status][$eq]=published&populate=*`;
  const res = await fetch(url, {
    headers: STRAPI_TOKEN ? { Authorization: `Bearer ${STRAPI_TOKEN}` } : {},
  });
  if (!res.ok) throw new Error(`Strapi responded ${res.status}`);
  const json = await res.json();
  // Strapi v5 flattens attributes onto the record; normalise defensively.
  return (json.data ?? []).map((d: any): EventRecord => {
    const a = d.attributes ?? d;
    return {
      id: String(d.id ?? a.id),
      title_id: a.title_id,
      title_en: a.title_en,
      slug: a.slug,
      status: a.status,
      startDateTime: a.startDateTime,
      endDateTime: a.endDateTime,
      locationType: a.locationType,
      venueAddress: a.venueAddress,
      virtualLink: a.virtualLink,
      bannerImage: a.bannerImage?.data?.attributes?.url ?? a.bannerImage?.url ?? a.bannerImage,
      description_id: a.description_id,
      description_en: a.description_en,
      agenda: a.agenda ?? [],
      speakers: (a.speakers?.data ?? a.speakers ?? []).map((s: any) => s.attributes ?? s),
      capacity: a.capacity ?? 0,
      registrationDeadline: a.registrationDeadline,
      price: a.price ?? 0,
      category: a.category,
      tags: a.tags ?? [],
    };
  });
}

export async function getEvents(): Promise<EventRecord[]> {
  try {
    const events = STRAPI_URL ? await fromStrapi() : fromSample();
    return events.sort(
      (a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime()
    );
  } catch (err) {
    console.warn('[data] Strapi fetch failed, falling back to sample content:', err);
    return fromSample();
  }
}

export async function getEventBySlug(slug: string): Promise<EventRecord | undefined> {
  const events = await getEvents();
  return events.find((e) => e.slug === slug);
}
