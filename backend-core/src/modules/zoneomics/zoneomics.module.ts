import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZoneomicsController } from './zoneomics.controller';
import { ZoneomicsService } from './zoneomics.service';
import { ZoneomicsModel } from './entities/zoneomics.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ZoneomicsModel])],
  controllers: [ZoneomicsController],
  providers: [ZoneomicsService],
  exports: [ZoneomicsService],
})
export class ZoneomicsModule {}
