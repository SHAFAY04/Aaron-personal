import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsInstance,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export enum EmailTemplateEnum {
  Welcome = 10,
  Registration = 20,
  Reset_Pw = 30,
  Content_Generated = 40,
}

export class AttachmentTypeDTO {
  @IsInstance(Buffer)
  content: Buffer;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  filename?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contentType?: string;
}

export class ContextTypeDTO {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content_view_Url?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  PRIVACY_LINK?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  TERMS_LINK?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  expires_in_min?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  otp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  user_name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  activation_link?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logo_url?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  to_name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  property_address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  county?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  report_date?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  report_filename?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  current_year?: string;
}

export class SendEmailDto {
  @IsEmail({}, { each: true })
  to: string[];

  @IsEnum(EmailTemplateEnum)
  template: EmailTemplateEnum;

  @IsObject()
  @ValidateNested()
  @Type(() => ContextTypeDTO)
  context: ContextTypeDTO;

  @IsOptional()
  @IsString()
  fromEmail: string;

  @IsOptional()
  @IsString()
  subject: string;

  @IsOptional()
  @IsArray()
  @IsEmail({}, { each: true })
  cc: string[];

  @IsOptional()
  @IsArray()
  @IsEmail({}, { each: true })
  bcc: string[];

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AttachmentTypeDTO)
  attachments: AttachmentTypeDTO[];
}
