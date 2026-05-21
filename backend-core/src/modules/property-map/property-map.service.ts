import { Injectable } from '@nestjs/common';
import { PropertyRequest } from '../property/property.request';
import { PropertyHelperService } from '../property-helper/property-helper.service';
import { mapToPropertyMap } from 'src/helpers/mappers/property-map.mapper';


@Injectable()
export class PropertyMapService {

    constructor(
        private readonly _propertyHelperService:PropertyHelperService
    ){}

    async getPropertyMapDetails(payload: PropertyRequest) {
        const property = await this._propertyHelperService.fetchPropertyDataV2(
          {
            realestatePropertyId: payload.realestatePropertyId,
          } as PropertyRequest,
          true,
        );
        if (!property) return {};
    
        return mapToPropertyMap(property)
      }
    
}
