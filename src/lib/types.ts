// Data model mirrors the Strapi content types in PRD §9.
import type { Locale } from '../i18n/utils';

export type EventStatus = 'draft' | 'published' | 'cancelled';
export type LocationType = 'physical' | 'virtual' | 'hybrid';
export type EventCategory = 'webinar' | 'workshop' | 'networking' | 'seminar' | 'other';

export interface AgendaItem {
  time: string; // "09:00"
  topic_id: string;
  topic_en?: string;
  speaker?: string;
}

export interface Speaker {
  id: string;
  name: string;
  title?: string;
  company?: string;
  bio_id?: string;
  bio_en?: string;
  photo?: string;
  linkedIn?: string;
}

export interface EventRecord {
  id: string;
  title_id: string;
  title_en?: string;
  slug: string;
  status: EventStatus;
  startDateTime: string; // ISO, WIB
  endDateTime?: string;
  locationType: LocationType;
  venueAddress?: string;
  virtualLink?: string;
  bannerImage?: string;
  description_id: string;
  description_en?: string;
  agenda: AgendaItem[];
  speakers: Speaker[];
  capacity: number; // 0 = unlimited
  registrationDeadline?: string;
  price: number;
  category: EventCategory;
  tags: string[];
}

export interface Registration {
  ticketUUID: string;
  eventSlug: string;
  fullName: string;
  email: string;
  phone?: string;
  companyName?: string;
  jobTitle?: string;
  locale: Locale;
  registeredAt: string;
  paymentStatus: 'free';
  ticketUrl: string;
  attended: boolean;
  attendedAt?: string;
}

// Locale-resolved helpers with id→fallback (PRD §7 fallback rule).
export function eventTitle(e: EventRecord, locale: Locale): string {
  return (locale === 'en' && e.title_en) || e.title_id;
}
export function eventDescription(e: EventRecord, locale: Locale): string {
  return (locale === 'en' && e.description_en) || e.description_id;
}
export function agendaTopic(a: AgendaItem, locale: Locale): string {
  return (locale === 'en' && a.topic_en) || a.topic_id;
}
export function speakerBio(s: Speaker, locale: Locale): string {
  return (locale === 'en' && s.bio_en) || s.bio_id || '';
}
