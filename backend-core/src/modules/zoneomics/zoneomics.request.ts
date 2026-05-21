import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ZoneDetailsRequest {
  
  @ApiProperty()
  @IsOptional()
  @IsString()
  // @IsIn(['zoning', 'plu', 'plu-tags', 'controls', 'gde-controls', 'parcels','geom'], {
  //   message: 'output_fields must be one of: zoning, plu, plu-tags, controls, gde-controls, parcels',
  // })
  output_fields?: string;
    
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty()
  @IsOptional()
  lng?: number;

  @ApiProperty()
  @IsOptional()
  lat?: number;

  @ApiProperty()
  @IsOptional()
  group_plu?: boolean;

  @ApiProperty()
  @IsOptional()
  replace_STF?: boolean;
}