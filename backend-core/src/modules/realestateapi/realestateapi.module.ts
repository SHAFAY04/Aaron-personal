import { Module } from '@nestjs/common';
import { RealestateapiController } from './realestateapi.controller';
import { RealestateapiService } from './realestateapi.service';
import { PreciselyModule } from '../precisely/precisely.module';

@Module({
  imports: [PreciselyModule],
  controllers: [RealestateapiController],
  providers: [RealestateapiService],
  exports: [RealestateapiService],
})
export class RealestateapiModule {}
