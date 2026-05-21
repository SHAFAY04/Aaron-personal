import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ReportTypeEnum } from 'src/constants/report.constant';
import { ContextTypeDTO } from '../../mail/dtos/SendEmail.Request.dto';

export class MailRecipientRequest {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  /** Optional per-client label shown in listings; defaults to property address when omitted. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reportDisplayName?: string;
}

export class MailReportToClientRequest {
  @ApiProperty()
  @IsInt()
  @IsOptional()
  id: number;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  propertyId: number;

  @ApiProperty({ enum: ReportTypeEnum })
  @IsEnum(ReportTypeEnum)
  @IsOptional()
  reportType?: ReportTypeEnum;

  @ApiProperty({ type: () => MailRecipientRequest, isArray: true })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MailRecipientRequest)
  to: MailRecipientRequest[];

  @ApiPropertyOptional({ type: () => ContextTypeDTO })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContextTypeDTO)
  context: ContextTypeDTO;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fromEmail: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subject: string;

  @ApiPropertyOptional({ type: () => [String] })
  @IsOptional()
  @IsArray()
  @IsEmail({}, { each: true })
  cc: string[];

  @ApiPropertyOptional({ type: () => [String] })
  @IsOptional()
  @IsArray()
  @IsEmail({}, { each: true })
  bcc: string[];
}
