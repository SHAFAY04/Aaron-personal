import { Body, Controller, Post } from '@nestjs/common';
import { SendEmailDto } from './dtos/SendEmail.Request.dto';
import { MailService } from './mail.service';
import {} from 'multer';

@Controller('mailer')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  // USED FOR TESTING PURPOSES ONLY.
  // @Post('send-mail')
  // async sendTemplateEmail(@Body() payload: SendEmailDto) {
  //   return this.mailService.sendTemplateEmail(payload);
  // }
}
