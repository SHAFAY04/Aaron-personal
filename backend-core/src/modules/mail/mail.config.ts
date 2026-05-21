import { MailerOptions } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { AppEnv } from 'src/helpers/env.helper';
import { EmailTemplateEnum } from './dtos/SendEmail.Request.dto';

export const MAILER_OPTIONS: MailerOptions = {
  transport: {
    host: AppEnv('SMTP_HOST', 'localhost'),
    port: +AppEnv('SMTP_PORT', 587),
    secure: AppEnv('SMTP_SECURE', false),
    auth: {
      user: AppEnv('SMTP_USER', ''),
      pass: AppEnv('SMTP_PASSWORD', ''),
    },
  },
  template: {
    dir: process.cwd() + '/src/modules/mail/email_templates',
    adapter: new HandlebarsAdapter(),
  },
};

export const MAIL_TEMPLATE_CONFIG = {
  [EmailTemplateEnum.Content_Generated]: {
    filename: 'content_generated.html',
  },
};
