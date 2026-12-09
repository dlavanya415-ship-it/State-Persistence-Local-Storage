import {
  RESOURCE_CATEGORIES,
  type ResourceCategory,
} from '../types/vault';

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 120;
export const URL_MAX_LENGTH = 500;
export const NOTES_MAX_LENGTH = 500;
export const TAG_MAX_COUNT = 5;
export const TAG_MAX_LENGTH = 24;
export const SEARCH_MAX_LENGTH = 120;

const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;
const MULTILINE_CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG_REGEX = /<[^>]*>?/g;
const ANGLE_BRACKETS_REGEX = /[<>]/g;
const TAG_ALLOWED_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9 ._-]*$/;

export interface ResourceFormInput {
  title: unknown;
  url: unknown;
  category: unknown;
  tagsInput: unknown;
  notes: unknown;
}

export type ValidationField =
  | 'title'
  | 'url'
  | 'category'
  | 'tagsInput'
  | 'notes';

export interface SanitizedResourcePayload {
  title: string;
  url: string;
  category: ResourceCategory;
  tags: string[];
  notes: string;
}

export interface ResourceValidationResult {
  valid: boolean;
  errors: Partial<Record<ValidationField, string>>;
  sanitized?: SanitizedResourcePayload;
}

export function isValidCategory(value: unknown): value is ResourceCategory {
  return (
    typeof value === 'string' &&
    (RESOURCE_CATEGORIES as readonly string[]).includes(value)
  );
}

/**
 * Strips control characters, HTML tags, and angle brackets, collapses whitespace,
 * and truncates to maxLength.
 */
export function sanitizeSingleLineText(
  value: unknown,
  maxLength: number = TITLE_MAX_LENGTH
): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value
    .replace(CONTROL_CHARS_REGEX, ' ')
    .replace(HTML_TAG_REGEX, '')
    .replace(ANGLE_BRACKETS_REGEX, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Sanitizes multi-line prose while preserving clean line breaks.
 */
export function sanitizeMultilineText(
  value: unknown,
  maxLength: number = NOTES_MAX_LENGTH
): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value
    .replace(/\r\n?/g, '\n')
    .replace(MULTILINE_CONTROL_CHARS_REGEX, '')
    .replace(HTML_TAG_REGEX, '')
    .replace(ANGLE_BRACKETS_REGEX, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeSearchQuery(value: unknown): string {
  return sanitizeSingleLineText(value, SEARCH_MAX_LENGTH);
}

export function validateAndSanitizeUrl(
  rawUrl: unknown
): { valid: true; url: string } | { valid: false; error: string } {
  if (typeof rawUrl !== 'string') {
    return { valid: false, error: 'URL is required.' };
  }

  const cleaned = rawUrl.replace(CONTROL_CHARS_REGEX, '').trim();
  if (!cleaned) {
    return { valid: false, error: 'URL is required.' };
  }

  if (cleaned.length > URL_MAX_LENGTH) {
    return {
      valid: false,
      error: `URL must be ${URL_MAX_LENGTH} characters or fewer.`,
    };
  }

  const lower = cleaned.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return {
      valid: false,
      error: 'Unsafe URL protocol is not allowed. Use http:// or https://.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return {
      valid: false,
      error: 'Enter a valid URL starting with http:// or https://.',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Only http:// and https:// URLs are supported.',
    };
  }

  if (
    !parsed.hostname ||
    (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')
  ) {
    return {
      valid: false,
      error: 'URL must include a valid domain name.',
    };
  }

  return { valid: true, url: parsed.href };
}

export function parseAndValidateTags(rawTags: unknown): {
  valid: boolean;
  tags: string[];
  error?: string;
} {
  const tokens: string[] = Array.isArray(rawTags)
    ? rawTags.filter((item): item is string => typeof item === 'string')
    : typeof rawTags === 'string'
      ? rawTags.split(',')
      : [];

  const sanitizedTags: string[] = [];
  const seenLower = new Set<string>();

  for (const token of tokens) {
    const trimmed = token
      .replace(CONTROL_CHARS_REGEX, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!trimmed) {
      continue;
    }

    if (trimmed.length > TAG_MAX_LENGTH) {
      return {
        valid: false,
        tags: [],
        error: `Each tag must be ${TAG_MAX_LENGTH} characters or fewer.`,
      };
    }

    if (!TAG_ALLOWED_REGEX.test(trimmed)) {
      return {
        valid: false,
        tags: [],
        error:
          'Tags may only contain letters, numbers, spaces, hyphens, underscores, or dots.',
      };
    }

    const key = trimmed.toLowerCase();
    if (!seenLower.has(key)) {
      seenLower.add(key);
      sanitizedTags.push(trimmed.toLowerCase());
    }
  }

  if (sanitizedTags.length > TAG_MAX_COUNT) {
    return {
      valid: false,
      tags: [],
      error: `Add up to ${TAG_MAX_COUNT} tags maximum.`,
    };
  }

  return { valid: true, tags: sanitizedTags };
}

export function sanitizeTagsForRehydration(rawTags: unknown): string[] {
  const tokens: string[] = Array.isArray(rawTags)
    ? rawTags.filter((item): item is string => typeof item === 'string')
    : typeof rawTags === 'string'
      ? rawTags.split(',')
      : [];

  const result: string[] = [];
  const seen = new Set<string>();

  for (const token of tokens) {
    const cleaned = sanitizeSingleLineText(token, TAG_MAX_LENGTH)
      .replace(/[^a-zA-Z0-9 ._-]/g, '')
      .trim()
      .toLowerCase();

    if (!cleaned || !TAG_ALLOWED_REGEX.test(cleaned)) {
      continue;
    }

    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }

    if (result.length >= TAG_MAX_COUNT) {
      break;
    }
  }

  return result;
}

export function validateResourceInput(
  input: ResourceFormInput
): ResourceValidationResult {
  const errors: Partial<Record<ValidationField, string>> = {};

  const rawTitle = typeof input.title === 'string' ? input.title : '';
  const sanitizedTitle = sanitizeSingleLineText(rawTitle, TITLE_MAX_LENGTH);

  if (rawTitle.trim().length > TITLE_MAX_LENGTH) {
    errors.title = `Title must be ${TITLE_MAX_LENGTH} characters or fewer.`;
  } else if (sanitizedTitle.length < TITLE_MIN_LENGTH) {
    errors.title = `Title must be at least ${TITLE_MIN_LENGTH} characters after removing markup.`;
  }

  const urlResult = validateAndSanitizeUrl(input.url);
  if (!urlResult.valid) {
    errors.url = urlResult.error;
  }

  if (!isValidCategory(input.category)) {
    errors.category = 'Select a valid category from the list.';
  }

  const tagsResult = parseAndValidateTags(input.tagsInput);
  if (!tagsResult.valid && tagsResult.error) {
    errors.tagsInput = tagsResult.error;
  }

  const rawNotes = typeof input.notes === 'string' ? input.notes : '';
  if (rawNotes.trim().length > NOTES_MAX_LENGTH) {
    errors.notes = `Notes must be ${NOTES_MAX_LENGTH} characters or fewer.`;
  }
  const sanitizedNotes = sanitizeMultilineText(rawNotes, NOTES_MAX_LENGTH);

  if (Object.keys(errors).length > 0 || !urlResult.valid || !isValidCategory(input.category)) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      title: sanitizedTitle,
      url: urlResult.url,
      category: input.category,
      tags: tagsResult.tags,
      notes: sanitizedNotes,
    },
  };
}
