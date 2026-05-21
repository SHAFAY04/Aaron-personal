import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export const DATABASE_CHIP = 'Database' as const;
export const WEB_ASSESSOR_CHIP = 'Web (Assessor)' as const;

export class FieldReferenceDto {
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber()
  mediaId?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  link?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  chip?: string | null;
}

export class TaggedScalarDto {
  @ApiProperty({ type: FieldReferenceDto })
  @ValidateNested()
  @Type(() => FieldReferenceDto)
  reference: FieldReferenceDto;

  @ApiProperty()
  @IsString()
  value: string;
}

export class WebsitesReferenceDto {
  @ApiProperty()
  @IsString()
  link: string;

  @ApiProperty({ example: WEB_ASSESSOR_CHIP })
  @IsString()
  chip: string;
}

//i could use AssessorWebDataBlockDto but ill create my own for webSearch removing assessor from everywhere
//because earlier we had only assessor so we gave it princess treatment. but now we have other websites as well.
export class WebDataBlockDto {
  @ApiProperty({ type: WebsitesReferenceDto })
  @ValidateNested()
  @Type(() => WebsitesReferenceDto)
  reference: WebsitesReferenceDto;

  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  data: Record<string, unknown>;
}

/**
 * Same envelope idea as assessor `webData`: one `reference` for the whole block,
 * `data` holds plain string rows (e.g. permitted land use lines).
 */
export class TaggedStringListBlockDto {
  @ApiProperty({ type: FieldReferenceDto })
  @ValidateNested()
  @Type(() => FieldReferenceDto)
  reference: FieldReferenceDto;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  data: string[];
}

/**
 * One source's slice of chain-of-title data inside conflicts.chainOfTitle.
 * Example tags: "Database", "Assessor", "Document:<documentKey>".
 */
export class ChainOfTitleSourceBlockDto {
  @ApiProperty({
    description:
      'Source tag, e.g. "Database", "Assessor", "Document:PropertyDeed-1"',
  })
  @IsString()
  tag: string;

  @ApiProperty({ type: FieldReferenceDto })
  @ValidateNested()
  @Type(() => FieldReferenceDto)
  reference: FieldReferenceDto;

  @ApiProperty({
    type: 'array',
    description:
      'Chain-of-title entries from this source. Fields are plain strings.',
  })
  @IsArray()
  data: Record<string, string>[];
}

export class DocumentDataBlockDto {
  @ApiProperty({ type: FieldReferenceDto })
  @ValidateNested()
  @Type(() => FieldReferenceDto)
  reference: FieldReferenceDto;

  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  data: Record<string, unknown>;
}

/**
 * Stored `property_view.data.webData`: one {@link WebDataBlockDto} per key
 * (e.g. `assessor`, `loopnet`, `commercialcafe`). Legacy saves may still be a flat record.
 */
//we totally removed WebDataTaggedDto because it was very specific to assessor because county website was the
//only website we were bringing data from earlier now with webSearch module we have a lot of sources so cant
//type strict each source
export type PropertyWebDataMap = Record<string, WebDataBlockDto>;
