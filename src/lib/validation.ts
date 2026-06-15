import { z } from 'zod';

// Registration input (PRD §4 / §9). honeypot must be empty (anti-spam, PRD §12).
export const registrationSchema = z.object({
  eventSlug: z.string().min(1),
  fullName: z.string().trim().min(2, 'form.error.fullName'),
  email: z.string().trim().email('form.error.email'),
  phone: z.string().trim().optional().default(''),
  companyName: z.string().trim().optional().default(''),
  jobTitle: z.string().trim().optional().default(''),
  locale: z.enum(['id', 'en']).default('id'),
  // Honeypot: bots fill it, humans don't. Must be empty.
  website: z.string().max(0).optional().default(''),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
