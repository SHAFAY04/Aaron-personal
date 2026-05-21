import { Module } from '@nestjs/common';
import { OpenaiManagerService } from './openai-manager.service';

@Module({
  providers: [OpenaiManagerService],
  exports: [OpenaiManagerService],
})
export class OpenaiManagerModule {}
