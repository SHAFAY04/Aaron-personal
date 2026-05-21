import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { PropertySwotService } from './property-swot.service';
import { GenerateSwotDTO, PatchSwotDTO } from './dtos/property-swot.request.dto';

@Controller('property-swot')
export class PropertySwotController {
  constructor(private readonly _propertySwotService: PropertySwotService) {}

  @Post('generate')
  async generate(@Body() body: GenerateSwotDTO) {
    return await this._propertySwotService.generate(body);
  }

  @Patch('update')
  async update(@Body() body: PatchSwotDTO) {
    return await this._propertySwotService.patch(body);
  }

  @Get('/by-property-id/:propertyId')
  async getByPropertyId(@Param('propertyId') propertyId: number) {
    return await this._propertySwotService.getByPropertyId(propertyId);
  }
}
