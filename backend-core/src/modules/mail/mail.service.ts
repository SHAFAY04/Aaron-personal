import { ConflictException, Injectable } from '@nestjs/common';
import { EmailTemplateEnum, SendEmailDto } from './dtos/SendEmail.Request.dto';
import { MailerService } from '@nestjs-modules/mailer';
import { MAIL_TEMPLATE_CONFIG } from './mail.config';

@Injectable()
export class MailService {
  constructor(private readonly nodeMailerService: MailerService) {}

  async sendTemplateEmail(payload: SendEmailDto) {
    const { to, cc, bcc, fromEmail, subject, context, template, attachments } =
      payload;

    try {
      return await this.nodeMailerService.sendMail({
        to,
        cc,
        bcc,
        from: fromEmail ? fromEmail : process.env.EMAIL_DEFAULT_FROM,
        subject,
        context,
        template:
          MAIL_TEMPLATE_CONFIG[EmailTemplateEnum.Content_Generated].filename,
        attachments,
      });
    } catch (error) {
      throw new ConflictException(error);
    }
  }
}
