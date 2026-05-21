import { Module } from '@nestjs/common';
import { RegridService } from './regrid.service';
import { RegridController } from './regrid.controller';

@Module({
  providers: [RegridService],
  controllers: [RegridController]
})
export class RegridModule {}
