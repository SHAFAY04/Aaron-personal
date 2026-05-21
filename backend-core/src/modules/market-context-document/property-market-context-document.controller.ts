import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import {
  AnswerMarketContextQueryDTO,
  DeleteMultiMarketContextDocumentRequest,
  DocumentStatusBatchRequestDTO,
  MarketContextDocumentListingRequest,
  ProcessMarketContextDocumentUploadDTO,
  ProcessMarketContextDocumentUploadListDTO,
} from './dtos/market-context-document.request';
import { buildKnowledgeBaseAskApiResponse } from '../copilot/knowledge-base-ask-api';
import { PropertyMarketContextDocumentService } from './property-market-context-document.service';

@Controller('property-market-context-document')
export class PropertyMarketContextDocumentController {
  constructor(
    private readonly _propertyMarketContextDocumentService: PropertyMarketContextDocumentService,
  ) {}

  @Post('/process-upload')
  async processUpload(@Body() body: ProcessMarketContextDocumentUploadDTO) {
    return await this._propertyMarketContextDocumentService.processUpload(body);
  }

  @Post('/process-upload-list')
  async processUploadList(
    @Body() body: ProcessMarketContextDocumentUploadListDTO,
  ) {
    return await this._propertyMarketContextDocumentService.processUploadList(
      body.items,
    );
  }

  @Post('/answer-query')
  async answerQuery(@Body() body: AnswerMarketContextQueryDTO) {
    const raw = await this._propertyMarketContextDocumentService.answerQuery(
      body.userQuery,
    );
    return buildKnowledgeBaseAskApiResponse(raw, { userQuery: body.userQuery });
  }

  @Post('document-listing')
  async documentListing(@Body() body: MarketContextDocumentListingRequest) {
    return await this._propertyMarketContextDocumentService.documentListing(
      body,
    );
  }

  @Get('document/:documentId')
  async getById(@Param('documentId') documentId: number) {
    return await this._propertyMarketContextDocumentService.getById(documentId);
  }

  @Delete('document-delete/:documentId')
  async documentDelete(@Param('documentId') documentId: number) {
    return await this._propertyMarketContextDocumentService.documentDelete(
      documentId,
    );
  }

  @Delete('document-delete-multi')
  async documentDeleteMulti(
    @Body() payload: DeleteMultiMarketContextDocumentRequest,
  ) {
    return await this._propertyMarketContextDocumentService.documentDeleteMulti(
      payload,
    );
  }

  @Post('document-status-batch')
  async documentStatusBatch(@Body() body: DocumentStatusBatchRequestDTO) {
    return await this._propertyMarketContextDocumentService.getDocumentStatusBatch(
      body.documentIds,
    );
  }

  @Post('retry-failed-document/:documentId')
  async retryFailedDocument(
    @Param('documentId', ParseIntPipe) documentId: number,
  ) {
    return await this._propertyMarketContextDocumentService.retryFailedDocument(
      documentId,
    );
  }
}
