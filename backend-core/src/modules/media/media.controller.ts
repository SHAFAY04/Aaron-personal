import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { MediaService } from './media.service';
import { async } from 'rxjs';
import { CreateUploadDto } from './dtos/media.request.dto';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('/createUpload')
  async createUpload(
    @Body() payload: CreateUploadDto,
  ) {
    return await this.mediaService.createUpload(payload);
  }

  @Get(`uploadFinal/:id`)
  async uploadFinal(@Param('id') id: number) {
    return await this.mediaService.uploadFinal(id);
  }

  @Get(`get-media-by-id/:id`)
  async getMediaById(@Param('id') id: number) {
    return await this.mediaService.getMediaById(id);
  }

  @Delete(`delete-media-by-id/:id`)
  async deleteMediaById(@Param('id') id: number) {
    return await this.mediaService.markForDeletionById(id);
  }
}
