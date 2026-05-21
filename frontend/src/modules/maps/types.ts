export interface MapDetailsRequestPayload {
  realestatePropertyId: number;
  includeAssessorData?: boolean;
  includeWebData?: boolean;
}

export interface ComparablesMapDetailsRequestPayload {
  propertyId: number;
  includePolygon?: boolean;
}

export interface MapPolygon {
  center_coordinates?: [number, number] | number[];
  coordinates?: number[][][] | number[][][][];
}

export interface MapDetailsResponse {
  polygon?: MapPolygon;
  address?: string;
  apn?: string;
  latitude?: number;
  longitude?: number;
  zoning?: string;
  propertyId?: number;
}
