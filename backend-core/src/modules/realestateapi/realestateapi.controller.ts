import { Body, Controller, Get, Post } from '@nestjs/common';
import { RealestateapiService } from './realestateapi.service';
import { ApiResponse } from '@nestjs/swagger';
import { AutoCompleteResponse } from './realestateapi.response';
import {
  AutoCompleteRequest,
  ComparableListingRequest,
  PropertyDetailRequest,
  PropertySearchRequest,
} from './realestateapi.request';
import { Authorized } from 'src/decorators/authorize.decorator';
import { CurrentUser } from 'src/decorators/current-user.decorator';
import { UserModel } from '../auth/entities/user.entity';

@Authorized()
@Controller('realestateapi')
export class RealestateapiController {
  constructor(private readonly _realestateapiService: RealestateapiService) {}

  @ApiResponse({ type: AutoCompleteResponse })
  @Post('auto-complete')
  async autoComplete(
    @CurrentUser() user: UserModel,
    @Body() payload: AutoCompleteRequest
  ) {
    console.log(123123123)
    return await this._realestateapiService.autoComplete(payload);
  }

  // @ApiResponse({ type: any })
  @Post('property-search')
  async propertySearch(@Body() payload: PropertySearchRequest) {
    return await this._realestateapiService.propertySearch(payload);
  }

  // @ApiResponse({ type: any })
  @Post('property-detail')
  async propertyDetail(@Body() payload: PropertyDetailRequest) {
    return await this._realestateapiService.propertyDetail(payload);
  }

  @Get('comparable-listing')
  async comparableListing(@Body() payload: ComparableListingRequest) {
    return await this._realestateapiService.comparableListing(payload);
  }
}
