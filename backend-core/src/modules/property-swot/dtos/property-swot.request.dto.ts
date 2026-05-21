import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SwotDataDTO {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  strengths: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  weaknesses: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  opportunities: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  threats: string[];
}

export class GenerateSwotDTO {
  @ApiProperty()
  @IsInt()
  propertyId: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  instructions?: string;

  @ApiPropertyOptional({ type: SwotDataDTO })
  @IsOptional()
  @ValidateNested()
  @Type(() => SwotDataDTO)
  existingSwotData?: SwotDataDTO;
}

export class PatchSwotDTO {
  @ApiProperty()
  @IsOptional()
  @IsInt()
  propertyId: number;

  @ApiProperty()
  @IsBoolean()
  isActive: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  strengths?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  weaknesses?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  opportunities?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  threats?: string[];
}
