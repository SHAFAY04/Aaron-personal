import { mapParcelBoundaryMapDetails } from './report-data-map.mapper';
import type { GeoJsonPolygonCoordinates } from 'src/dtos/parcel-boundary-map.dto';
import type { BasicInfoResponse } from 'src/modules/property/property.response';

describe('mapParcelBoundaryMapDetails', () => {
  it('uses [0, 0] center and empty coordinates when basic has no lat/lng and no boundary', () => {
    const basic: Partial<BasicInfoResponse> = {};
    expect(mapParcelBoundaryMapDetails(basic, null)).toEqual({
      center_coordinates: [0, 0],
      coordinates: [],
    });
    expect(mapParcelBoundaryMapDetails(basic, undefined)).toEqual({
      center_coordinates: [0, 0],
      coordinates: [],
    });
  });

  it('maps basic latitude / longitude from tagged .value to center', () => {
    const basic: Partial<BasicInfoResponse> = {
      latitude: { value: 35.75 },
      longitude: { value: -78.79 },
    };
    const ring: number[][] = [
      [35.76, -78.78],
      [35.75, -78.8],
      [35.76, -78.78],
    ];
    const polygon: GeoJsonPolygonCoordinates = [ring];
    const parcel = {
      geometry: { type: 'Polygon' as const, coordinates: polygon },
    };

    const result = mapParcelBoundaryMapDetails(basic, parcel);
    expect(result.center_coordinates).toEqual([35.75, -78.79]);
    expect(result.coordinates).toEqual(polygon);
  });

  it('falls back to empty coordinates when geometry is missing or has no coordinates', () => {
    const basic: Partial<BasicInfoResponse> = {
      latitude: { value: 1 },
      longitude: { value: 2 },
    };
    expect(
      mapParcelBoundaryMapDetails(basic, { geometry: { type: 'Polygon' } })
        .coordinates,
    ).toEqual([]);
  });
});
