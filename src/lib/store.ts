import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Registration } from './types';

/**
 * Registration store.
 *
 * MVP: a JSON file on disk (data/registrations.json). The PRD targets
 * PostgreSQL-via-Strapi; this module is the single seam to swap for a
 * Strapi POST /api/registrations call in production.
 */

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'registrations.json');

async function readAll(): Promise<Registration[]> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    return JSON.parse(raw) as Registration[];
  } catch {
    return [];
  }
}

async function writeAll(rows: Registration[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(rows, null, 2), 'utf-8');
}

export async function findRegistration(
  eventSlug: string,
  email: string
): Promise<Registration | undefined> {
  const rows = await readAll();
  const lower = email.toLowerCase();
  return rows.find((r) => r.eventSlug === eventSlug && r.email.toLowerCase() === lower);
}

export async function findByUUID(uuid: string): Promise<Registration | undefined> {
  const rows = await readAll();
  return rows.find((r) => r.ticketUUID === uuid);
}

export async function listByEvent(eventSlug: string): Promise<Registration[]> {
  const rows = await readAll();
  return rows
    .filter((r) => r.eventSlug === eventSlug)
    .sort((a, b) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime());
}

export async function countByEvent(eventSlug: string): Promise<number> {
  const rows = await readAll();
  return rows.filter((r) => r.eventSlug === eventSlug).length;
}

export async function createRegistration(reg: Registration): Promise<Registration> {
  const rows = await readAll();
  rows.push(reg);
  await writeAll(rows);
  return reg;
}

export async function markAttended(uuid: string): Promise<Registration | undefined> {
  const rows = await readAll();
  const reg = rows.find((r) => r.ticketUUID === uuid);
  if (!reg) return undefined;
  if (!reg.attended) {
    reg.attended = true;
    reg.attendedAt = new Date().toISOString();
    await writeAll(rows);
  }
  return reg;
}
