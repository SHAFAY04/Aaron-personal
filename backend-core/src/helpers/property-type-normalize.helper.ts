/**
 * Canonical property type for the `property_view.property_type` column and filters:
 * trim, collapse internal whitespace to single spaces, title-case each word
 * (e.g. "office property", "OFFICE PROPERTY" → "Office Property").
 */
export function normalizePropertyType(
  value: string | null | undefined,
): string | null {
  if (value == null || typeof value !== 'string') return null;
  const collapsed = value.trim().replace(/\s+/g, ' ');
  if (!collapsed) return null;
  return collapsed
    .split(' ')
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(' ');
}

/**
 * Reads property type from property view JSON (`core.basicInfo`, then `core.lotInformation`) and normalizes for the column only — does not mutate `data`.
 */
export function extractNormalizedPropertyTypeFromViewPayload(
  payload: Record<string, unknown> | null | undefined,
): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const core = payload.core as Record<string, unknown> | undefined;
  if (!core || typeof core !== 'object') return null;

  const basicInfo = core.basicInfo as Record<string, unknown> | undefined;
  const fromBasic =
    (basicInfo as { propertyType?: { value?: string } } | undefined)
      ?.propertyType?.value ?? null;

  const lotInformation = core.lotInformation as
    | { propertyType?: { value?: string } }
    | undefined;
  const fromLot = lotInformation?.propertyType?.value ?? null;

  const raw =
    (fromBasic && fromBasic.trim()) || (fromLot && fromLot.trim()) || null;
  return normalizePropertyType(raw);
}

/**
 * Keeps strings whose value contains `search` (case-insensitive). Empty or whitespace `search` returns all.
 */
export function filterPropertyTypeStringsBySearch(
  types: string[],
  search: string | undefined,
): string[] {
  const q = search?.trim();
  if (!q) return types;
  const lower = q.toLowerCase();
  return types.filter((t) => t.toLowerCase().includes(lower));
}
