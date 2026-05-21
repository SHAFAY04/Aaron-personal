import { Module } from '@nestjs/common';
import { PreciselyService } from './precisely.service';
import { PreciselyController } from './precisely.controller';

@Module({
  controllers: [PreciselyController],
  providers: [PreciselyService],
  exports: [PreciselyService],
})
export class PreciselyModule {}
