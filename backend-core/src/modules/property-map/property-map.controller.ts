import { Body, Controller, Post } from '@nestjs/common';
import { PropertyRequest } from '../property/property.request';
import { PropertyMapService } from './property-map.service';

@Controller('property-map')
export class PropertyMapController {

    constructor(
        private readonly _propertyMapService:PropertyMapService
    ){}

    @Post('property-map-details')
    async getPropertyMapDetails(@Body() payload: PropertyRequest) {
      return await this._propertyMapService.getPropertyMapDetails(payload);
      
    }
}
