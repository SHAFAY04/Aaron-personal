import { ApiProperty } from '@nestjs/swagger';
import { IsInstance, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class CreatePropertyReportDocumentForVersionDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  propertyReportId: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  version: number;

  @ApiProperty({ type: 'string', format: 'binary' })
  @IsInstance(Buffer)
  pdfBuffer: Buffer;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  propertyAddressSnapshot: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reportTypeSnapshot: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reportTitleSnapshot: string;
}
