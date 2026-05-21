import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsNumber,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { GetMediaResponse } from 'src/modules/media/dtos/media.response.dto';
import { PropertyMarketContextDocumentStatusEnum } from '../entities/property-market-context-document.entity';

export class ProcessMarketContextDocumentUploadResponseDTO {
  @IsBoolean()
  skippedEmbeddingAndGraph: boolean;

  @IsNumber()
  propertyMarketContextDocumentId: number;

  @IsNumber()
  mediaId: number;

  @IsOptional()
  @IsString()
  message?: string;
}

export class ProcessUploadListSuccessItemDTO {
  @IsNumber()
  mediaId: number;

  @IsNumber()
  propertyMarketContextDocumentId: number;

  @IsBoolean()
  skippedEmbeddingAndGraph: boolean;

  @IsOptional()
  @IsString()
  message?: string;
}

export class ProcessUploadListFailedItemDTO {
  @IsNumber()
  mediaId: number;

  @IsOptional()
  @IsNumber()
  propertyMarketContextDocumentId?: number;

  @IsString()
  error: string;
}

export class ProcessUploadListResponseDTO {
  @IsNumber()
  successCount: number;

  @IsNumber()
  failedCount: number;

  @ValidateIf((_, v: string | null) => v !== null)
  @IsString()
  errorMessage: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProcessUploadListSuccessItemDTO)
  successResults: ProcessUploadListSuccessItemDTO[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProcessUploadListFailedItemDTO)
  failedResults: ProcessUploadListFailedItemDTO[];
}

export class GetMarketContextDocumentResponse {
  @IsNumber()
  id: number;

  @IsOptional()
  @IsString()
  key?: string;

  @IsEnum(PropertyMarketContextDocumentStatusEnum)
  status: PropertyMarketContextDocumentStatusEnum;

  @IsDate()
  createdAt: Date;

  @IsObject()
  @ValidateNested()
  @Type(() => GetMediaResponse)
  media: GetMediaResponse;
}
