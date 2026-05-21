import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class WebSearchChatDto {
  @ApiProperty({
    description: 'Natural-language question to answer using live web search.',
    example: 'What is the average commercial cap rate in Northwest Arkansas in 2025?',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(8000)
  query: string;

  @ApiPropertyOptional({
    description:
      'Plain-text transcript of prior User/Assistant turns so follow-ups (e.g. adding city after an address) stay grounded.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(48000)
  conversationContext?: string;

  @ApiPropertyOptional({
    description:
      'When true (default), runs market-context document RAG in parallel with web search for substantive queries. Set false to force web-only.',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  includeInternalDocuments?: boolean;
}
