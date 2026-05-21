import { Body, Controller, Post } from '@nestjs/common';
import { PreciselyService } from './precisely.service';
import { ByAddressRequest, ByLocationRequest } from './precisely.request';
import { Authorized } from 'src/decorators/authorize.decorator';

@Authorized()
@Controller('precisely')
export class PreciselyController {
  constructor(private readonly _preciselyService: PreciselyService) {}

  @Post('get-risk-flood-by-address')
  async getRiskFloodByAddress(@Body() payload: ByAddressRequest) {
    return await this._preciselyService.getRiskFloodByAddress(payload);
  }

  @Post('get-pois-by-address')
  async getPOIsByAddress(@Body() payload: ByAddressRequest) {
    return await this._preciselyService.getPOIsByAddress(payload);
  }

  @Post('get-parcel-boundary-by-address')
  async getParcelBoundaryByAddress(@Body() payload: ByAddressRequest) {
    return await this._preciselyService.getParcelBoundaryByAddress(payload);
  }

  @Post('get-parcel-boundary-by-location')
  async getParcelBoundaryByLocation(@Body() payload: ByLocationRequest) {
    return await this._preciselyService.getParcelBoundaryByLocation(payload);
  }

  @Post('get-property-information')
  async getPropertyInformation(@Body() payload: ByAddressRequest) {
    return await this._preciselyService.getPropertyInformation(payload);
  }
}
