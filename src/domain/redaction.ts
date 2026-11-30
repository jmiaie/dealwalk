/**
 * src/domain/redaction.ts
 *
 * Deterministic local PII masking, used as the first pass before any cloud
 * call when the "Redact before sending" toggle is on.
 *
 * PRIVACY: this module never logs, never console.log, and never includes
 * the input or output text in error messages.
 *
 * Patterns masked:
 *   - Phone numbers (US and international, common formats)
 *   - Email addresses
 *   - Street-address-like text (number + street word + road type)
 *
 * Extra tokens (property display name, raw address string if present) are
 * also masked when provided, in case they contain PII.
 */

// ── Replacement tokens ────────────────────────────────────────────────────────
const PHONE_TOKEN   = '[PHONE]'
const EMAIL_TOKEN   = '[EMAIL]'
const ADDRESS_TOKEN = '[ADDRESS]'
const CUSTOM_TOKEN  = '[REDACTED]'

// ── Patterns ──────────────────────────────────────────────────────────────────

// Phone: matches most US/international formats
// e.g. (555) 123-4567 | 555-123-4567 | +1 555 123 4567 | 5551234567
const PHONE_RE =
  /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g

// Email
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g

// Street address: starts with 1–5 digits, then a word, then a road-type suffix
// e.g. "123 Oak Street" | "1122 N Main Ave" | "45 W. Broadway Blvd"
const ADDRESS_RE =
  /\b\d{1,5}\s+(?:[NSEW]\.?\s+)?[A-Za-z]+(?:\s+[A-Za-z]+)?\s+(?:St(?:reet)?|Ave(?:nue)?|Blvd|Boulevard|Rd|Road|Dr(?:ive)?|Ln|Lane|Ct|Court|Pl|Place|Way|Hwy|Highway|Pkwy|Parkway)\b/gi

const STREET_SUFFIX =
  '(?:St(?:reet)?|Ave(?:nue)?|Blvd|Boulevard|Rd|Road|Dr(?:ive)?|Ln|Lane|Ct|Court|Pl|Place|Way|Hwy|Highway|Pkwy|Parkway)'

// Street name + suffix with NO house number, e.g. "Walnut St", "Maple Court".
// Case-sensitive on the name (capitalized words only), so ordinary text such as
// "the street" or "a way" is untouched. Leading determiners are excluded.
const STREET_ONLY_RE = new RegExp(
  '\\b(?!(?:The|This|That|These|Those|An?|Each|Every|Our|Their|Its)\\b)' +
    '[A-Z][a-z]+(?:\\s+[A-Z][a-z]+)?\\s+' + STREET_SUFFIX + '\\b',
  'g',
)

// House number + capitalized street name with NO suffix, e.g. "1122 Oak",
// "1122 N Main". Needs 3-5 digits so "2 coats" / "12 windows" are untouched, and
// skips prices ("$1200 Total"), years ("2024 Inspection"), and a few unit words.
const BARE_NUMBER_RE =
  /(?<![$\d.,])\b(?!(?:19|20)\d{2}\b)\d{3,5}\s+(?:[NSEW]\.?\s+)?(?!(?:Sq|Square|Sqft|Feet|Ft|Inspection|Report|Total|Estimate|Budget|Dollars?|Units?|Years?|Days?|Hours?|Items?)\b)[A-Z][a-z]+\b/g

/**
 * Apply deterministic masking to a text string.
 *
 * @param text        The text to redact. Never logged.
 * @param extraTokens Optional additional strings (e.g. property display name,
 *                    address) to mask by exact match (case-insensitive).
 *                    These are compared structurally only; never logged.
 */
export function maskPII(text: string, extraTokens: string[] = []): string {
  let out = text

  // Mask structured PII first (most specific to least)
  out = out.replace(PHONE_RE,   PHONE_TOKEN)
  out = out.replace(EMAIL_RE,   EMAIL_TOKEN)
  out = out.replace(ADDRESS_RE, ADDRESS_TOKEN)
  out = out.replace(STREET_ONLY_RE, ADDRESS_TOKEN)
  out = out.replace(BARE_NUMBER_RE, ADDRESS_TOKEN)

  // Mask any extra tokens provided by the caller (e.g. property display name
  // if it looks like an address, or the raw address string).
  for (const token of extraTokens) {
    const t = token.trim()
    if (t.length < 3) continue // too short to be meaningful
    // Escape regex special chars in the token
    const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(escaped, 'gi')
    out = out.replace(re, CUSTOM_TOKEN)
  }

  return out
}

// Non-global copies for .test(): a global regex keeps lastIndex between calls,
// which makes repeated .test() results unreliable.
const PHONE_TEST   = new RegExp(PHONE_RE.source)
const EMAIL_TEST   = new RegExp(EMAIL_RE.source)
const ADDRESS_TEST = new RegExp(ADDRESS_RE.source, 'i')
const STREET_ONLY_TEST = new RegExp(STREET_ONLY_RE.source)
const BARE_NUMBER_TEST = new RegExp(BARE_NUMBER_RE.source)

// A whole display name that is just "street name + suffix", any letter case
// ("Walnut St", "walnut st", "Maple Court"). Anchored, so it only applies to
// short names, not to free text.
const NAME_SUFFIX_ONLY_TEST = new RegExp(
  '^\\s*[A-Za-z]+(?:\\s+[A-Za-z]+)?\\s+' + STREET_SUFFIX + '\\.?\\s*$',
  'i',
)

// A bare "house number + one or two words" (e.g. "1122 Oak", "1122 N Main")
// has no road-type suffix but is still address-like.
const BARE_ADDRESS_TEST = /^\s*\d{1,6}\s+[A-Za-z.]+(?:\s+[A-Za-z.]+)?\s*$/

/**
 * Returns true when the text contains patterns that look like PII.
 * Stateless: safe to call repeatedly.
 */
export function containsPII(text: string): boolean {
  return (
    PHONE_TEST.test(text) ||
    EMAIL_TEST.test(text) ||
    ADDRESS_TEST.test(text) ||
    STREET_ONLY_TEST.test(text) ||
    BARE_NUMBER_TEST.test(text)
  )
}

/** True when the text looks like a street address (used for display names). */
export function looksLikeStreetAddress(text: string): boolean {
  return (
    ADDRESS_TEST.test(text) ||
    STREET_ONLY_TEST.test(text) ||
    BARE_NUMBER_TEST.test(text) ||
    NAME_SUFFIX_ONLY_TEST.test(text) ||
    BARE_ADDRESS_TEST.test(text)
  )
}

/**
 * Exact-match tokens for a stored address: the full string and its street
 * line (text before the first comma). Used so an address typed into a note
 * is masked even when it does not match the street pattern.
 */
export function addressMaskTokens(address: string): string[] {
  const full = address.trim()
  const streetLine = full.split(',')[0]?.trim() ?? ''
  return streetLine && streetLine !== full ? [full, streetLine] : [full]
}
