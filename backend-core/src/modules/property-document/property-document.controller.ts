import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import {
  ProcessDocumentUploadDTO,
  ProcessDocumentUploadListDTO,
} from './dtos/property-document.request';
import { PropertyDocumentService } from './property-document.service';

@Controller('property-document')
export class PropertyDocumentController {
  constructor(
    private readonly _propertyDocumentService: PropertyDocumentService,
  ) {}

  @Post('/process-upload')
  async processUpload(@Body() body: ProcessDocumentUploadDTO) {
    return await this._propertyDocumentService.processUpload(body);
  }

  @Post('/process-upload-list')
  async processUploadList(@Body() body: ProcessDocumentUploadListDTO) {
    return await this._propertyDocumentService.processUploadList(body.items);
  }

  @Get('document-listing/:propertyId')
  async Listing(@Param('propertyId') propertyId: number) {
    return await this._propertyDocumentService.listing(propertyId);
  }

  @Get('document/:documentId')
  async getById(@Param('documentId') documentId: number) {
    return await this._propertyDocumentService.getById(documentId);
  }

  @Delete('document-delete/:documentId')
  async documentDelete(@Param('documentId') documentId: number) {
    return await this._propertyDocumentService.documentDelete(documentId);
  }
}
