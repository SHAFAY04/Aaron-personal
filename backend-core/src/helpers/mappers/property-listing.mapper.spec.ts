import {
  PropertyDetailCoreResponse,
  ZoningInformationResponse,
} from 'src/modules/property/property.response';
import { MapToZoneomicsResponse } from './zoneomics.mapper';
import { mergeZoneomicsIntoPropertyDetailCore } from './property-listing.mapper';

function minimalCore(): PropertyDetailCoreResponse {
  const core = new PropertyDetailCoreResponse();
  core.zoningInformation = new ZoningInformationResponse();
  return core;
}

describe('mergeZoneomicsIntoPropertyDetailCore', () => {
  it('omits permittedLandUses and developmentControls when Zoneomics data is empty (no coverage)', () => {
    const core = minimalCore();
    const zone = MapToZoneomicsResponse({});
    mergeZoneomicsIntoPropertyDetailCore(core, zone);
    expect(core.permittedLandUses).toBeUndefined();
    expect(core.developmentControls).toBeUndefined();
  });

  it('sets permittedLandUses when PLU lists or flags are present', () => {
    const core = minimalCore();
    const zone = MapToZoneomicsResponse({
      permitted_land_uses: {
        as_of_right: ['Residential'],
      },
    });
    mergeZoneomicsIntoPropertyDetailCore(core, zone);
    expect(core.permittedLandUses).toBeDefined();
    expect(core.permittedLandUses?.asOfRight?.data).toEqual(['Residential']);
    expect(core.developmentControls).toBeUndefined();
  });

  it('sets developmentControls when at least one control value is present', () => {
    const core = minimalCore();
    const zone = MapToZoneomicsResponse({
      controls: { max_far: '1.5' },
    });
    mergeZoneomicsIntoPropertyDetailCore(core, zone);
    expect(core.developmentControls).toBeDefined();
    expect(core.permittedLandUses).toBeUndefined();
  });

  it('does not set developmentControls when all control fields are empty', () => {
    const core = minimalCore();
    const zone = MapToZoneomicsResponse({
      zone_details: { zone_code: 'R1' },
      controls: {},
    });
    mergeZoneomicsIntoPropertyDetailCore(core, zone);
    expect(core.developmentControls).toBeUndefined();
    expect(core.zoningInformation.zoningDistrict).toBeDefined();
  });

  it('does not set developmentControls when controls contain only unmapped meaningful keys', () => {
    const core = minimalCore();
    const zone = MapToZoneomicsResponse({
      zone_details: { zone_code: 'R1' },
      controls: { some_unmapped_control: '123' },
    });
    mergeZoneomicsIntoPropertyDetailCore(core, zone);
    expect(core.developmentControls).toBeUndefined();
  });

  it('does not set permittedLandUses when PLU flags are null (not real booleans)', () => {
    const core = minimalCore();
    const zone = MapToZoneomicsResponse({
      permitted_land_uses: { single_family_permitted: null },
    });
    mergeZoneomicsIntoPropertyDetailCore(core, zone);
    expect(core.permittedLandUses).toBeUndefined();
  });

  it('sets permittedLandUses from a real boolean PLU flag', () => {
    const core = minimalCore();
    const zone = MapToZoneomicsResponse({
      permitted_land_uses: { single_family_permitted: true },
    });
    mergeZoneomicsIntoPropertyDetailCore(core, zone);
    expect(core.permittedLandUses?.singleFamilyPermitted).toBeDefined();
  });
});
