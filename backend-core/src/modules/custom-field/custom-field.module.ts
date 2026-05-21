import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomFieldModel } from './entities/custom-field.entity';
import { CustomFieldService } from './custom-field.service';
import { CustomFieldController } from './custom-field.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CustomFieldModel])],
  controllers: [CustomFieldController],
  providers: [CustomFieldService],
  exports: [CustomFieldService],
})
export class CustomFieldModule {}
