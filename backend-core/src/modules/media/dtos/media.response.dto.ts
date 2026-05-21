import { IsEnum, IsNumber, IsObject, IsString } from 'class-validator';
import { MediaStatusEnum, MediaTypeEnum } from '../entities/media.entity';
import { ApiProperty } from '@nestjs/swagger';

export class GetMediaResponse {
  @ApiProperty()
  @IsNumber()
  id: number;

  @ApiProperty({ enum: MediaTypeEnum })
  @IsEnum(MediaTypeEnum)
  type: MediaTypeEnum;

  @ApiProperty()
  @IsObject()
  meta: any;

  @ApiProperty({ enum: MediaStatusEnum })
  @IsEnum(MediaStatusEnum)
  status: MediaStatusEnum;

  @ApiProperty()
  @IsString()
  url: string;

  @ApiProperty()
  @IsString()
  viewUrl: string;

  @ApiProperty()
  @IsString()
  downloadUrl: string;
}

export class CreateUploadResponse {
  @ApiProperty()
  @IsNumber()
  id: number;

  @ApiProperty()
  @IsString()
  file_path: string;

  @ApiProperty()
  @IsString()
  access_key_id: string;

  @ApiProperty()
  @IsString()
  secret_access_key: string;

  @ApiProperty()
  @IsString()
  session_token: string;

  @ApiProperty()
  @IsString()
  expiration: string;
}
