import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Authorized } from 'src/decorators/authorize.decorator';
import { ZoneomicsService } from './zoneomics.service';
import { ZoneDetailsRequest } from './zoneomics.request';
import { ZoneDetailsResponseDto } from './zoneomics.response';

@ApiTags('zoneomics') // Added for better Swagger organization
@Authorized()
@Controller('zoneomics')
export class ZoneomicsController {
  constructor(private readonly _zoneomicsService: ZoneomicsService) {}

  @ApiResponse({ 
    type: ZoneDetailsResponseDto, 
    status: 200, 
    description: 'Returns detailed zoning information and parcel boundaries.' 
  })
  @Post('zone-detail')
  async getZoneDetail(@Body() payload: ZoneDetailsRequest): Promise<ZoneDetailsResponseDto> {
    return await this._zoneomicsService.getZoneDetails(payload);
  }

//   @Get('visualize-boundary')
// async getBoundary(@Query('address') address: string) {
//   return await this._zoneomicsService.getPolygonVisualization(address);
// }

}