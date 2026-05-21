import { ParcelBoundaryModel } from 'src/modules/property/entities/parcel-boundary.entity';
import { ParcelBoundaryV2, PlacesResponse } from 'preciselyapis-client';

export function MapToParcelBoundaryModel(
  parcelBoundary: ParcelBoundaryV2,
): ParcelBoundaryModel {
  const model = new ParcelBoundaryModel();

  if (parcelBoundary.parcelApn) model.parcelApn = parcelBoundary.parcelApn;
  model.center = parcelBoundary.center as any;
  if (parcelBoundary.parcelAreaSqFt)
    model.parcelAreaSqFt = parcelBoundary.parcelAreaSqFt;
  model.geometry = parcelBoundary.geometry as any;
  model.rawData = parcelBoundary as any;

  return model;
}
export function leafletPolygonToGeoJson(leaflet: number[][][]) {
  // Leaflet: [[[lat,lng]]]
  const ring: [number, number][] = leaflet[0].map(([lat, lng]) => [lng, lat]);

  return {
    type: 'Polygon' as const,
    coordinates: [ring],
  };
}

export function parseWktToLeaflet(wkt: string): number[][][] {
  // Use a typed array to avoid "not assignable to parameter of type 'never'" error
  const points: number[][] = [];
  const rings: number[][][] = [];

  // If input is empty or null, return empty array immediately
  if (!wkt) return rings;

  /**
   * Regex to extract coordinate pairs.
   * Match 1: Longitude (-118.388...)
   * Match 2: Latitude (33.815...)
   */
  const coordRegex = /(-?\d+\.\d+)\s+(-?\d+\.\d+)/g;
  let match;

  while ((match = coordRegex.exec(wkt)) !== null) {
    const lng = parseFloat(match[1]);
    const lat = parseFloat(match[2]);

    if (!isNaN(lat) && !isNaN(lng)) {
      // Leaflet requires [Latitude, Longitude] order
      points.push([lat, lng]);
    }
  }

  // Leaflet expects polygons as an array of rings (usually just one ring)
  if (points.length > 0) {
    rings.push(points);
  }

  return rings;
}
export function MapToPOIs(poiRaw: PlacesResponse): string {
  let result = '';
  let poiList = new Array<string>();

  if (poiRaw.poi && poiRaw.poi.length) {
    for (let item of poiRaw.poi) {
      let poi = '';
      if (item.name) poi += item.name;
      if (item.name && item.distance?.value)
        poi += ` (${item.distance.value} mi)`;
      poiList.push(poi);
    }
  }

  result = poiList.join(', ');
  return result;
}

export function MapToListParcelBoundaryModel(
  parcelBoundaries: ParcelBoundaryV2[],
): ParcelBoundaryModel[] {
  return parcelBoundaries.map((parcelBoundary) =>
    MapToParcelBoundaryModel(parcelBoundary),
  );
}
