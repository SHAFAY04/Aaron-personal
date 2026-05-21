import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { PropertyService } from './property.service';
import {
  DeleteMultiPropertyDataRequest,
  LocationCountsListingRequest,
  PropertyListingRequest,
  PropertyRequest,
  PropertyTypesListingRequest,
  UpdatePropertyViewRequest,
} from './property.request';
import { Authorized } from 'src/decorators/authorize.decorator';
import { ListingResponse } from '../base/base.response';
import { LocationCountResponse } from './property.response';

@Authorized()
@Controller('property')
export class PropertyController {
  constructor(private readonly _propertyService: PropertyService) {}

  @Post(`property-details`)
  async getPropertyDetails(@Body() payload: PropertyRequest) {
    payload.includeComparableListing = false;
    const cached = await this._propertyService.getPropertyViewDetails(payload);
    if (cached) return cached;
    return await this._propertyService.getPropertyDetails(payload);
  }
  @Post(`test-core-cleanup`)
  async testResponseCoreNARemoval(@Body() payload: PropertyRequest) {
    payload.includeComparableListing = false;
    payload.includeAssessorData = false;
    const cached = await this._propertyService.getPropertyViewDetails(payload);
    if (cached) return cached;
    return await this._propertyService.testResponseCoreNARemoval(payload);
  }

  @Patch(`property-view`)
  async updatePropertyView(@Body() payload: UpdatePropertyViewRequest) {
    return await this._propertyService.updatePropertyView(payload);
  }

  @Post('property-listing')
  async propertyListing(@Body() payload: PropertyListingRequest) {
    return await this._propertyService.propertyListing(payload);
  }

  @Post('property-view-listing')
  async propertyViewListing(@Body() payload: PropertyListingRequest) {
    return await this._propertyService.propertyViewListing(payload);
  }

  @Post('property-view-listing/property-types')
  async propertyViewListingPropertyTypes(
    @Body() payload: PropertyTypesListingRequest,
  ): Promise<ListingResponse<string[]>> {
    return await this._propertyService.getPropertyViewListingPropertyTypes(
      payload,
    );
  }

  @Post('location-counts')
  async locationCounts(
    @Body() payload: LocationCountsListingRequest,
  ): Promise<ListingResponse<LocationCountResponse[]>> {
    return await this._propertyService.locationCounts(payload);
  }

  @Delete('delete-property-data-all')
  async deletePropertyDataAll() {
    return await this._propertyService.deletePropertyDataAll();
  }

  @Delete('delete-property-data-by-id/:propertyId')
  async deletePropertyDataById(@Param('propertyId') propertyId: number) {
    return await this._propertyService.deletePropertyDataById(propertyId);
  }

  // TODO: Consider adding a transaction wrapper so that a failure mid-way does
  //       not leave only some properties partially cleaned.
  @Delete('delete-multi-property-data')
  async deleteMultiPropertyDataByIds(
    @Body() payload: DeleteMultiPropertyDataRequest,
  ) {
    return await this._propertyService.deleteMultiPropertyDataByIds(payload);
  }
}
