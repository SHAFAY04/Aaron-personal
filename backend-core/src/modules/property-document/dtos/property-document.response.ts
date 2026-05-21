import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { GetMediaResponse } from 'src/modules/media/dtos/media.response.dto';
import {
  MediaTypeEnum,
  MediaStatusEnum,
} from 'src/modules/media/entities/media.entity';
import { PropertyDocumentStatusEnum } from '../entities/propertyDocuments.entity';

export class ProcessUploadResponseDTO {
  @IsBoolean()
  skippedOcr: boolean;

  @IsNumber()
  propertyDocumentId: number;

  @IsNumber()
  mediaId: number;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  ocrDataFormatted?: any;
}

export class GetDocumentResponse {
  @IsNumber()
  id: number;

  @IsEnum(PropertyDocumentStatusEnum)
  status: PropertyDocumentStatusEnum;

  @IsObject()
  @ValidateNested()
  @Type(() => GetMediaResponse)
  media: GetMediaResponse;
}
