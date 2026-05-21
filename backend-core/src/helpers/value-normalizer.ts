/**
 * Deterministic value normalization for conflict detection.
 * Each function produces a canonical form so that equivalent values
 * always compare as equal regardless of source formatting.
 */

// ─── Null / Empty ───────────────────────────────────────────

export function isEmptyValue(val: any): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' || trimmed.toUpperCase() === 'N/A';
  }
  return false;
}

// ─── Currency ───────────────────────────────────────────────

export function normalizeCurrency(val: any): number | null {
  if (isEmptyValue(val)) return null;
  const str = String(val).replace(/[$,\s]/g, '').replace(/[^\d.\-]/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

export function currencyMatch(a: any, b: any): boolean {
  const na = normalizeCurrency(a);
  const nb = normalizeCurrency(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  return Math.abs(na - nb) < 1; // $0.99 tolerance for rounding
}

// ─── Dates ──────────────────────────────────────────────────

export function normalizeDate(val: any): string | null {
  if (isEmptyValue(val)) return null;
  const str = String(val).trim().replace(/(\d+)(st|nd|rd|th)/gi, '$1');
  const parsed = new Date(str);
  if (isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dateMatch(a: any, b: any): boolean {
  const na = normalizeDate(a);
  const nb = normalizeDate(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  return na === nb;
}

// ─── Area (sqft, acres) ────────────────────────────────────

export function normalizeArea(val: any): number | null {
  if (isEmptyValue(val)) return null;
  const str = String(val)
    .replace(/,/g, '')
    .replace(/(sq\.?\s*ft\.?|sqft|square\s*feet|acres?|ac\.?)/gi, '')
    .trim();
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

export function areaMatch(a: any, b: any): boolean {
  const na = normalizeArea(a);
  const nb = normalizeArea(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  if (na === 0 && nb === 0) return true;
  const max = Math.max(Math.abs(na), Math.abs(nb));
  if (max === 0) return true;
  return Math.abs(na - nb) / max <= 0.01; // 1% tolerance
}

// ─── Text (names, types, descriptions) ─────────────────────

export function normalizeText(val: any): string | null {
  if (isEmptyValue(val)) return null;
  return String(val)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;:'"!?]/g, '');
}

export function textMatch(a: any, b: any): boolean {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  return na === nb;
}

// ─── Generic Number ─────────────────────────────────────────

export function normalizeNumber(val: any): number | null {
  if (isEmptyValue(val)) return null;
  const str = String(val).replace(/[,\s]/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

export function numberMatch(a: any, b: any): boolean {
  const na = normalizeNumber(a);
  const nb = normalizeNumber(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  return na === nb;
}

// ─── Boolean ────────────────────────────────────────────────

export function normalizeBoolean(val: any): boolean | null {
  if (isEmptyValue(val)) return null;
  const str = String(val).trim().toLowerCase();
  if (['true', 'yes', '1', 'y'].includes(str)) return true;
  if (['false', 'no', '0', 'n'].includes(str)) return false;
  return null;
}

export function booleanMatch(a: any, b: any): boolean {
  const na = normalizeBoolean(a);
  const nb = normalizeBoolean(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  return na === nb;
}

// ─── Address ──────────────────────────────────────────────

/**
 * Extracts and normalizes just the street portion of an address.
 * Strips city/state/zip, directionals, and common abbreviations
 * so "123 N Main St, Fayetteville, AR 72701" matches "123 North Main Street".
 */
export function normalizeAddress(val: any): string | null {
  if (isEmptyValue(val)) return null;

  let str = String(val).trim();

  // Remove everything after the first comma (city, state, zip)
  const commaIdx = str.indexOf(',');
  if (commaIdx > 0) str = str.substring(0, commaIdx);

  str = str.toLowerCase().replace(/[.,#]/g, '');

  const abbrevs: [RegExp, string][] = [
    [/\bstreet\b/g, 'st'],
    [/\bavenue\b/g, 'ave'],
    [/\bdrive\b/g, 'dr'],
    [/\broad\b/g, 'rd'],
    [/\bboulevard\b/g, 'blvd'],
    [/\blane\b/g, 'ln'],
    [/\bcourt\b/g, 'ct'],
    [/\bcircle\b/g, 'cir'],
    [/\bplace\b/g, 'pl'],
    [/\bnorth\b/g, 'n'],
    [/\bsouth\b/g, 's'],
    [/\beast\b/g, 'e'],
    [/\bwest\b/g, 'w'],
    [/\bapartment\b/g, 'apt'],
    [/\bsuite\b/g, 'ste'],
  ];
  for (const [pattern, replacement] of abbrevs) {
    str = str.replace(pattern, replacement);
  }

  return str.replace(/\s+/g, ' ').trim() || null;
}

export function addressMatch(a: any, b: any): boolean {
  const na = normalizeAddress(a);
  const nb = normalizeAddress(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  if (na === nb) return true;
  return na.startsWith(nb) || nb.startsWith(na);
}

// ─── Owner Name ─────────────────────────────────────────

/**
 * Normalizes owner names to handle "First Last" vs "LAST, FIRST MIDDLE" formats.
 * Returns a sorted array of name tokens for order-independent comparison.
 */
export function normalizeOwnerName(val: any): string[] | null {
  if (isEmptyValue(val)) return null;

  let str = String(val).trim().toLowerCase();

  // Remove common suffixes/prefixes
  str = str
    .replace(/\b(jr|sr|ii|iii|iv|mr|mrs|ms|dr|rev|trust|trustee|etal|et al)\b\.?/g, '')
    .replace(/[.,;:'"]/g, '');

  // Split on comma (LAST, FIRST MIDDLE format) or space
  const tokens = str
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  return tokens.sort();
}

export function ownerNameMatch(a: any, b: any): boolean {
  const na = normalizeOwnerName(a);
  const nb = normalizeOwnerName(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  if (na.length === 0 && nb.length === 0) return true;

  // Exact token set match
  if (na.length === nb.length && na.every((t, i) => t === nb[i])) return true;

  // Subset match: if the shorter set is fully contained in the longer
  const [shorter, longer] = na.length <= nb.length ? [na, nb] : [nb, na];
  return shorter.every((t) => longer.includes(t));
}

// ─── Numeric with Tolerance ─────────────────────────────

export function numberMatchWithTolerance(
  a: any,
  b: any,
  tolerancePct = 0.01,
): boolean {
  const na = normalizeNumber(a);
  const nb = normalizeNumber(b);
  if (na === null && nb === null) return true;
  if (na === null || nb === null) return false;
  if (na === nb) return true;
  const max = Math.max(Math.abs(na), Math.abs(nb));
  if (max === 0) return true;
  return Math.abs(na - nb) / max <= tolerancePct;
}
