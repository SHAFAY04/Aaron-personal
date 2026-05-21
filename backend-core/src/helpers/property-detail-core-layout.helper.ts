/**
 * Property detail API and property_view JSON store core field groups under `core`.
 * This helper migrates legacy flat shapes in place for reads/writes.
 */
const CORE_NESTED_KEYS = [
  'basicInfo',
  // 'lastTransactionDetails',
  'location',
  'lotInformation',
  'zoningInformation',
  'assessmentAndTaxInformation',
  'mortgageInformation',
  'chainOfTitle',
  'permittedLandUses',
  'developmentControls',
] as const;

export function ensurePropertyDetailCoreLayout(
  data: Record<string, any> | null | undefined,
): void {
  if (!data || typeof data !== 'object') return;

  const existingCore =
    data.core && typeof data.core === 'object' ? { ...data.core } : {};

  for (const k of CORE_NESTED_KEYS) {
    if (
      Object.prototype.hasOwnProperty.call(data, k) &&
      data[k] !== undefined
    ) {
      existingCore[k] = data[k];
      delete data[k];
    }
  }

  data.core = existingCore;
}
