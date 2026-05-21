import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  MinLength,
} from 'class-validator';
import type { MediaMeta, MediaTypeEnum } from '../entities/media.entity';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUploadDto {

  @ApiProperty()
  @IsBoolean()
  isPublic:boolean

  @ApiProperty()
  @IsString()
  fileName: string;

  @ApiProperty()
  @IsOptional()
  meta: MediaMeta;

  @ApiProperty()
  @IsString()
  mediaType: MediaTypeEnum;


  @ApiProperty()
  @IsInt()
  @IsOptional()
  userId: number;
}
