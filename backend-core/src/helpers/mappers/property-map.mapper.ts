import { ParcelBoundaryMapDetailsDto } from "src/dtos/parcel-boundary-map.dto";
import { PropertyModel } from "src/modules/property/entities/property.entity";
import { mapParcelBoundaryMapDetails } from "./report-data-map.mapper";
import { PropertyMapResponse } from "src/modules/property-map/dtos/property-map.response";

export function mapToPropertyMap(
    property: PropertyModel,
  ) {
    let result = new PropertyMapResponse()
  
    const parcelBoundary = property?.parcelBoundaries?.[0] ?? null;
  
    let mapData: ParcelBoundaryMapDetailsDto = {
      center_coordinates: [],
      coordinates: [],
    };
    if (parcelBoundary) mapData = mapParcelBoundaryMapDetails(parcelBoundary);
  
    result.address = property.propertyInfos[0].address.address ?? ""
    result.apn = property.lotInfos[0].apn?? ""
    result.latitude=property.propertyInfos[0].latitude?? 0
    result.longitude = property.propertyInfos[0].longitude?? 0
    result.zoning = property.lotInfos[0].zoning ?? ""
    result.polygon = mapData;
    result.propertyId=property.id
    
    return result;
  
  }