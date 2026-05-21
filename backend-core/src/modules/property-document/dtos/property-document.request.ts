import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, ValidateNested } from 'class-validator';

export class ProcessDocumentUploadDTO {
  @ApiProperty()
  @IsInt()
  mediaId: number;

  @ApiProperty()
  @IsInt()
  propertyId: number;
}

export class ProcessDocumentUploadListDTO {
  @ApiProperty({ type: [ProcessDocumentUploadDTO] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProcessDocumentUploadDTO)
  items: ProcessDocumentUploadDTO[];
}
