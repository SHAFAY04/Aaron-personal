import { Body, Controller, Delete, Param, Post } from '@nestjs/common';
import { CustomFieldService } from './custom-field.service';
import {
  CreateCustomFieldRequest,
  CustomFieldListingRequest,
} from './dtos/custom-field.request.dto';

@Controller('custom-field')
export class CustomFieldController {
  constructor(private readonly _customFieldService: CustomFieldService) {}

  @Post('create')
  async create(@Body() payload: CreateCustomFieldRequest) {
    return await this._customFieldService.create(payload);
  }

  @Post('listing')
  async listing(@Body() payload: CustomFieldListingRequest) {
    return await this._customFieldService.listing(payload);
  }

  @Delete(':id')
  async delete(@Param('id') id: number) {
    return await this._customFieldService.delete(id);
  }
}
