import { Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailController } from './mail.controller';
import { MailService } from './mail.service';
import { MAILER_OPTIONS } from './mail.config';

@Module({
  imports: [MailerModule.forRoot(MAILER_OPTIONS)],
  controllers: [MailController],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
