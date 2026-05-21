import {
  hasAnyMeaningfulZoneomicsControl,
  hasUsableZoneomicsData,
  MapToZoneomicsResponse,
  zoneomicsControlScalarToString,
} from './zoneomics.mapper';

describe('zoneomicsControlScalarToString', () => {
  it('treats Zoneomics NA and N/A sentinels as empty (display N/A)', () => {
    expect(zoneomicsControlScalarToString('NA')).toBe('N/A');
    expect(zoneomicsControlScalarToString('N/A')).toBe('N/A');
    expect(zoneomicsControlScalarToString(' na ')).toBe('N/A');
    expect(zoneomicsControlScalarToString('1.5')).toBe('1.5');
  });
});

describe('hasAnyMeaningfulZoneomicsControl', () => {
  it('is false when every field is NA/N/A sentinels', () => {
    expect(
      hasAnyMeaningfulZoneomicsControl({
        max_far: 'NA',
        max_coverage: 'N/A',
        minimum_lot_area_sq_ft: '  na  ',
      }),
    ).toBe(false);
  });

  it('is true when at least one field has a real value', () => {
    expect(
      hasAnyMeaningfulZoneomicsControl({
        max_far: 'NA',
        minimum_front_setback_ft: '15',
      }),
    ).toBe(true);
  });
});

describe('hasUsableZoneomicsData', () => {
  it('is false for null, undefined, and empty mapped Zoneomics payload', () => {
    expect(hasUsableZoneomicsData(null)).toBe(false);
    expect(hasUsableZoneomicsData(undefined)).toBe(false);
    expect(hasUsableZoneomicsData(MapToZoneomicsResponse({}))).toBe(false);
  });

  it('is false when PLU only has null flags (no lists, no booleans)', () => {
    const zone = MapToZoneomicsResponse({
      permitted_land_uses: { single_family_permitted: null },
    });
    expect(hasUsableZoneomicsData(zone)).toBe(false);
  });

  it('is true when zone code, PLU list, control, or parcel exists', () => {
    expect(
      hasUsableZoneomicsData(
        MapToZoneomicsResponse({ zone_details: { zone_code: 'R1' } }),
      ),
    ).toBe(true);
    expect(
      hasUsableZoneomicsData(
        MapToZoneomicsResponse({
          permitted_land_uses: { as_of_right: ['A'] },
        }),
      ),
    ).toBe(true);
    expect(
      hasUsableZoneomicsData(
        MapToZoneomicsResponse({ controls: { max_far: '1' } }),
      ),
    ).toBe(true);
    expect(
      hasUsableZoneomicsData(
        MapToZoneomicsResponse({
          parcels: [{ boundary: 'x' }],
        }),
      ),
    ).toBe(true);
    expect(
      hasUsableZoneomicsData(
        MapToZoneomicsResponse({
          permitted_land_uses: { single_family_permitted: true },
        }),
      ),
    ).toBe(true);
  });

  it('is false when only controls are present and all are NA placeholders', () => {
    const zone = MapToZoneomicsResponse({
      controls: {
        max_far: 'NA',
        max_coverage: 'N/A',
        minimum_lot_area_sq_ft: 'NA',
      },
    });
    expect(hasUsableZoneomicsData(zone)).toBe(false);
  });
});

describe('MapToZoneomicsResponse controls', () => {
  it('maps Zoneomics short field names (min_* / max_*) into our DTO keys', () => {
    const z = MapToZoneomicsResponse({
      controls: {
        min_lot_area_sq_ft: '7000',
        min_lot_width_ft: '60',
        max_building_height_ft: '30',
        min_front_yard_ft: '20',
        min_side_yard_ft: '8',
        min_rear_yard_ft: '25',
        max_far: 'NA',
      },
    });
    expect(z.controls?.minimum_lot_area_sq_ft).toBe('7000');
    expect(z.controls?.minimum_lot_width_ft).toBe('60');
    expect(z.controls?.maximum_building_height_ft).toBe('30');
    expect(z.controls?.minimum_front_setback_ft).toBe('20');
    expect(z.controls?.minimum_side_setback_ft).toBe('8');
    expect(z.controls?.minimum_rear_setback_ft).toBe('25');
    expect(z.controls?.max_far).toBe('NA');
  });

  it('prefers minimum_* when both naming styles are present', () => {
    const z = MapToZoneomicsResponse({
      controls: {
        minimum_lot_area_sq_ft: '8000',
        min_lot_area_sq_ft: '7000',
      },
    });
    expect(z.controls?.minimum_lot_area_sq_ft).toBe('8000');
  });
});
