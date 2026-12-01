import { z } from 'zod';

/**
 * Shared backend Zod validation primitives for phone numbers, PIN codes, and required strings.
 */

export const PHONE_10_REGEX = /^\d{10}$/;
export const PIN_6_REGEX = /^\d{6}$/;

/** Required 10-digit numeric phone number (trims whitespace before checking). */
export const phone10Schema = z
    .string()
    .trim()
    .regex(PHONE_10_REGEX, 'Phone number must be exactly 10 digits (numbers only)');

/** Required 6-digit numeric PIN / postal code. */
export const pin6Schema = z
    .string()
    .trim()
    .regex(PIN_6_REGEX, 'PIN / Postal code must be exactly 6 digits (numbers only)');

/** Required non-empty trimmed string. */
export const requiredTextSchema = (label: string, minLen = 1) =>
    z.string().trim().min(minLen, `${label} is required`);
