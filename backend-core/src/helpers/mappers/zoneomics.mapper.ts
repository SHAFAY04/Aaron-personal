import { ZoneDetailsResponseDto } from 'src/modules/zoneomics/zoneomics.response';

/**
 * Zoneomics control values are usually strings; avoid `String(object)` → `[object Object]`.
 * The API often sends `"NA"` (no slash) for unknown fields — treat like missing so we do not
 * think every control is “meaningful” and emit a full `developmentControls` shell of N/A.
 */
export function zoneomicsControlScalarToString(v: unknown): string {
  if (v === null || v === undefined || v === '') return 'N/A';
  if (typeof v === 'string') {
    const t = v.trim();
    if (t === '') return 'N/A';
    const u = t.toUpperCase();
    if (u === 'NA' || u === 'N/A') return 'N/A';
    return t;
  }
  if (typeof v === 'number' || typeof v === 'boolean') {
    return String(v);
  }
  return 'N/A';
}

/** True if at least one control field would not serialize to N/A (omit empty `developmentControls`). */
export function hasAnyMeaningfulZoneomicsControl(
  c: Record<string, unknown>,
): boolean {
  return Object.values(c).some(
    (v) => zoneomicsControlScalarToString(v) !== 'N/A',
  );
}

function nonEmptyString(v: unknown): boolean {
  return typeof v === 'string' && v.trim() !== '';
}

function pluListHasEntries(arr: unknown): boolean {
  if (!Array.isArray(arr) || arr.length === 0) return false;
  return arr.some((x) => x != null && String(x).trim() !== '');
}

/**
 * True when Zoneomics returned real zone / PLU / control / parcel payload.
 * Empty `data: {}` (e.g. no coverage) maps to false so property merge can skip Zoneomics entirely.
 */
export function hasUsableZoneomicsData(
  zoneData: ZoneDetailsResponseDto | null | undefined,
): boolean {
  if (!zoneData) return false;

  const zd = zoneData.zone_details as unknown as
    | Record<string, unknown>
    | undefined;
  if (zd) {
    for (const v of Object.values(zd)) {
      if (nonEmptyString(v)) return true;
    }
  }

  const plu = zoneData.permitted_land_uses as Record<string, unknown> | undefined;
  if (plu) {
    for (const listKey of ['as_of_right', 'conditional_uses', 'prohibited'] as const) {
      if (pluListHasEntries(plu[listKey])) return true;
    }
    const boolKeys = [
      'single_family_permitted',
      'two_family_permitted',
      'multi_family_permitted',
      'commercial_uses_permitted',
      'industrial_uses_permitted',
      'adu_local_permitted',
      'adu_state_permitted',
      'short_term_rentals_permitted',
    ] as const;
    for (const k of boolKeys) {
      if (typeof plu[k] === 'boolean') return true;
    }
  }

  const ctrl = zoneData.controls as Record<string, unknown> | undefined;
  if (ctrl && hasAnyMeaningfulZoneomicsControl(ctrl)) return true;

  if (zoneData.parcels?.length) return true;

  return false;
}

/**
 * Maps raw Zoneomics API response to the standardized Response DTO.
 * Handles both Nested and Flat control structures from the API.
 */
export function MapToZoneomicsResponse(raw: any): ZoneDetailsResponseDto {
  const result = new ZoneDetailsResponseDto();

  // Basic Coordinates
  result.lat = raw.lat;
  result.lng = raw.lng;

  // Zone Details
  result.zone_details = {
    zone_code: raw.zone_details?.zone_code,
    zone_name: raw.zone_details?.zone_name,
    zone_type: raw.zone_details?.zone_type,
    zone_sub_type: raw.zone_details?.zone_sub_type,
    zone_guide: raw.zone_details?.zone_guide,
    link: raw.zone_details?.link,
  };

  // Permitted Land Uses — omit list keys when absent (no default []).
  const rawPlu = raw.permitted_land_uses;
  result.permitted_land_uses = {
    ...(rawPlu?.as_of_right !== undefined && rawPlu.as_of_right !== null
      ? { as_of_right: rawPlu.as_of_right }
      : {}),
    ...(rawPlu?.conditional_uses !== undefined && rawPlu.conditional_uses !== null
      ? { conditional_uses: rawPlu.conditional_uses }
      : {}),
    ...(rawPlu?.prohibited !== undefined && rawPlu.prohibited !== null
      ? { prohibited: rawPlu.prohibited }
      : {}),
    single_family_permitted: rawPlu?.single_family_permitted,
    two_family_permitted: rawPlu?.two_family_permitted,
    multi_family_permitted: rawPlu?.multi_family_permitted,
    commercial_uses_permitted: rawPlu?.commercial_uses_permitted,
    industrial_uses_permitted: rawPlu?.industrial_uses_permitted,
    adu_local_permitted: rawPlu?.adu_local_permitted,
    adu_state_permitted: rawPlu?.adu_state_permitted,
    short_term_rentals_permitted: rawPlu?.short_term_rentals_permitted,
  };

  // Controls — API may send `minimum_*` (older) or `min_*` / `max_*` short names (current).
  const rc = raw.controls as Record<string, unknown> | undefined;
  const pick = (primary: string, ...fallbacks: string[]): string | undefined => {
    const keys = [primary, ...fallbacks];
    for (const k of keys) {
      if (rc && Object.prototype.hasOwnProperty.call(rc, k)) {
        const v = rc[k];
        if (v === undefined || v === null) continue;
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          return String(v);
        }
      }
    }
    return undefined;
  };

  result.controls = {
    max_far: pick('max_far'),
    max_coverage: pick('max_coverage'),
    max_impervious_coverage_percentage: pick(
      'max_impervious_coverage_percentage',
    ),
    min_side_yard_at_least_one_ft: pick('min_side_yard_at_least_one_ft'),
    min_side_yard_both_ft: pick('min_side_yard_both_ft'),
    min_landscaped_space_percentage: pick('min_landscaped_space_percentage'),
    open_space_percentage: pick('open_space_percentage'),
    private_open_space_percentage: pick('private_open_space_percentage'),
    max_density_du_per_acre: pick('max_density_du_per_acre'),
    minimum_building_area_sq_ft: pick(
      'minimum_building_area_sq_ft',
      'min_building_area_sq_ft',
    ),
    minimum_lot_area_sq_ft: pick(
      'minimum_lot_area_sq_ft',
      'min_lot_area_sq_ft',
    ),
    hillside_overlay_district_lot_area_minimum_sq_ft: pick(
      'hillside_overlay_district_lot_area_minimum_sq_ft',
    ),
    minimum_lot_width_ft: pick('minimum_lot_width_ft', 'min_lot_width_ft'),
    minimum_buildable_street_frontage: pick(
      'minimum_buildable_street_frontage',
      'min_buildable_street_frontage',
    ),
    hillside_overlay_district_lot_minimum_width_ft: pick(
      'hillside_overlay_district_lot_minimum_width_ft',
    ),
    minimum_rear_setback_ft: pick(
      'minimum_rear_setback_ft',
      'min_rear_yard_ft',
    ),
    minimum_side_setback_ft: pick(
      'minimum_side_setback_ft',
      'min_side_yard_ft',
    ),
    minimum_front_setback_ft: pick(
      'minimum_front_setback_ft',
      'min_front_yard_ft',
    ),
    maximum_building_height_ft: pick(
      'maximum_building_height_ft',
      'max_building_height_ft',
    ),
  };

  // Parcels
  result.parcels = (raw.parcels || []).map((p) => ({
    boundary: p.boundary,
  }));

  return result;
}
