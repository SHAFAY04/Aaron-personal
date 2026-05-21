import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { WebsearchService } from './websearch.service';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';
import { WebSearchChatDto } from './dtos/web-search-chat.dto';


@Controller('websearch')
export class WebsearchController {
  constructor(private readonly _webSearchService: WebsearchService,
    private readonly _openAiManagerService: OpenaiManagerService
  ) {}

  /**
   * Free-form web search answers (Nest-hosted; uses OPENAI_WEB_SEARCH_MODEL +
   * JSON structuring pass). Same auth as the rest of the API.
   */
  @Post('/chat')
  async webSearchChat(@Body() body: WebSearchChatDto) {
    return await this._webSearchService.webSearchChat(
      body.query,
      body.conversationContext,
      {
        includeInternalDocuments: body.includeInternalDocuments !== false,
      },
    );
  }

  @Get(':propertyId')
  async searchPropertyDetailsOnline(
    @Param('propertyId', ParseIntPipe) propertyId: number,
  ) {
    return await this._webSearchService.searchPropertyDetailsOnline(propertyId);
  }
    
  @Get('/chat/:propertyId')
  async getPropertyDetailLaymenSummary(
      @Param('propertyId', ParseIntPipe) propertyId: number
  ){
      return await this._webSearchService.getPropertyDetailLaymenSummary(propertyId)
  }
  
  // WebSearch Modules API
  @Post('/property-address-search')
  async getPropertyDetailsByWebSearch(
    @Body() payload: {
      address?: string;
      county?: string;
      city?: string;
    },
  ) {
    const address = (payload?.address ?? '').trim();
    const county = (payload?.county ?? '').trim();
    const city = (payload?.city ?? '').trim();

    if (!address || !county) {
      throw new BadRequestException(
        'address and county are required. Send either { propertyAddress: { address, county, city? } } or { address, county, city? }.',
      );
    }

    return await this._openAiManagerService.getPropertyDetailsByWebSearch({
      address,
      county,
      city: city || undefined,
    });
  }
}
