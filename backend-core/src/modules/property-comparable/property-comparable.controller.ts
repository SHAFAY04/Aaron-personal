import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Authorized } from 'src/decorators/authorize.decorator';
import { PropertyComparableService } from './property-comparable.service';
import {
  ComparableListingByPropertyRequest,
  ComparablePropertyTypesRequest,
} from './dtos/property-comparable.request.dto';
import { ListingResponse } from '../base/base.response';

@Authorized()
@Controller('property-comparable')
export class PropertyComparableController {
  constructor(
    private readonly _propertyComparableService: PropertyComparableService,
  ) {}

  @Post('comparable-listing')
  async getComparableListing(
    @Body() payload: ComparableListingByPropertyRequest,
  ) {
    return await this._propertyComparableService.getComparableListing(payload);
  }

  @Post('comparable-map-listing')
  async getComparableListingWithMap(
    @Body() payload: ComparableListingByPropertyRequest,
  ) {
    payload.includePolygon = true;
    return await this._propertyComparableService.getComparableListing(payload);
  }

  @Post('comparable-listing/property-types')
  async comparableListingPropertyTypes(
    @Body() payload: ComparablePropertyTypesRequest,
  ): Promise<ListingResponse<string[]>> {
    return await this._propertyComparableService.getComparableListingPropertyTypes(
      payload,
    );
  }
}
