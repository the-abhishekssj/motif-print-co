export type ContactValidationResult =
  | { valid: true; value: string; kind: 'email' | 'phone' }
  | { valid: false; error: string };

export type NameValidationResult =
  | { valid: true; value: string }
  | { valid: false; error: string };

const NAME_PATTERN = /^[\p{L}\s.'’-]{2,120}$/u;
const LETTER_PATTERN = /\p{L}/gu;
const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const PHONE_FORMAT_PATTERN = /^\+?[\d\s().-]+$/;

/**
 * Validates that a customer name contains real alphabetic characters rather than random symbols or digits.
 */
export function validateCustomerName(raw: string): NameValidationResult {
  const trimmed = raw.trim();
  if (trimmed.length < 2) {
    return {
      valid: false,
      error: 'Please enter your name (at least 2 characters).',
    };
  }
  if (trimmed.length > 120) {
    return {
      valid: false,
      error: 'Name must be 120 characters or fewer.',
    };
  }
  const letters = trimmed.match(LETTER_PATTERN);
  if (!NAME_PATTERN.test(trimmed) || !letters || letters.length < 2) {
    return {
      valid: false,
      error: 'Please enter a valid name using letters.',
    };
  }
  return { valid: true, value: trimmed };
}

/**
 * Validates that an inquiry contact field is either a well-formed email address
 * or a real phone / WhatsApp number with 10 to 15 digits.
 */
export function validateInquiryContact(raw: string): ContactValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter a phone number or email address.',
    };
  }
  if (trimmed.length > 160) {
    return {
      valid: false,
      error: 'Contact details must be 160 characters or fewer.',
    };
  }

  if (trimmed.includes('@')) {
    if (/\s/.test(trimmed) || trimmed.includes('..') || !EMAIL_PATTERN.test(trimmed)) {
      return {
        valid: false,
        error: 'Please enter a valid email address (e.g. you@email.com).',
      };
    }
    const tld = trimmed.split('.').pop() ?? '';
    if (!/^[a-zA-Z]{2,}$/.test(tld)) {
      return {
        valid: false,
        error: 'Please enter a valid email address with a valid domain.',
      };
    }
    return { valid: true, value: trimmed, kind: 'email' };
  }

  if (!PHONE_FORMAT_PATTERN.test(trimmed)) {
    if (/[a-zA-Z]/.test(trimmed)) {
      return {
        valid: false,
        error: 'Enter a valid email address (including @) or a 10–15 digit phone number.',
      };
    }
    return {
      valid: false,
      error: 'Enter a valid 10–15 digit phone number (e.g. +91 98200 41200) or email address.',
    };
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return {
      valid: false,
      error: 'Phone number must have 10–15 digits (e.g. +91 98200 41200), or enter an email.',
    };
  }

  if (trimmed.startsWith('+91') && digits.length !== 12) {
    return {
      valid: false,
      error: 'Numbers starting with +91 must contain 10 digits after the country code.',
    };
  }

  if (new Set(digits).size === 1) {
    return {
      valid: false,
      error: 'Please enter a real phone number.',
    };
  }

  return { valid: true, value: trimmed, kind: 'phone' };
}
