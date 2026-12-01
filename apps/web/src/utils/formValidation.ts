/**
 * Shared frontend form validation and input sanitization helpers.
 * Enforces strict numeric-only 10-digit phone numbers, 6-digit PIN/postal codes,
 * email format, and non-empty required field checks across all forms.
 */

export const PHONE_REGEX_10 = /^\d{10}$/;
export const PIN_REGEX_6 = /^\d{6}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Strip all non-digit characters from an input string. */
export function sanitizeDigits(value: string, maxLength?: number): string {
    const digits = value.replace(/\D/g, '');
    return maxLength !== undefined ? digits.slice(0, maxLength) : digits;
}

/** Sanitize a phone number input to digits only, capped at 10 digits. */
export function sanitizePhone10(value: string): string {
    return sanitizeDigits(value, 10);
}

/** Sanitize a PIN / postal code input to digits only, capped at 6 digits. */
export function sanitizePin6(value: string): string {
    return sanitizeDigits(value, 6);
}

/** Check whether a phone number is exactly 10 digits. */
export function isValidPhone10(value: string): boolean {
    return PHONE_REGEX_10.test(value.trim());
}

/** Check whether a PIN / postal code is exactly 6 digits. */
export function isValidPin6(value: string): boolean {
    return PIN_REGEX_6.test(value.trim());
}

/** Check whether an email address has a valid format. */
export function isValidEmail(value: string): boolean {
    return EMAIL_REGEX.test(value.trim());
}

/** Check whether a required text field is non-empty after trimming. */
export function isRequiredFilled(value: string | null | undefined): boolean {
    return typeof value === 'string' && value.trim().length > 0;
}
