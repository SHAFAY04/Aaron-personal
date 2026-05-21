import { Module } from '@nestjs/common';
import { CopilotController } from './copilot.controller';
import { CopilotService } from './copilot.service';
import { PropertyMarketContextDocumentModule } from 'src/modules/market-context-document/property-market-context-document.module';

@Module({
  imports: [PropertyMarketContextDocumentModule],
  controllers: [CopilotController],
  providers: [CopilotService],
})
export class CopilotModule {}
