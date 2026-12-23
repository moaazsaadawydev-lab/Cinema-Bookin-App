import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType } from '@cinema/contracts';
import * as fs from 'fs';
import Handlebars from 'handlebars';
import * as path from 'path';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const TEMPLATE_CONFIG: Partial<
  Record<NotificationType, { file: string; defaultSubject: string }>
> = {
  [NotificationType.EMAIL_VERIFICATION]: {
    file: 'email-verification.hbs',
    defaultSubject: 'Verify your Cinema email',
  },
  [NotificationType.PASSWORD_RESET]: {
    file: 'password-reset.hbs',
    defaultSubject: 'Reset your Cinema password',
  },
  [NotificationType.SECURITY_ALERT]: {
    file: 'security-alert.hbs',
    defaultSubject: 'Cinema security alert',
  },
  [NotificationType.BOOKING_CONFIRMED]: {
    file: 'booking-confirmed.hbs',
    defaultSubject: 'Your Cinema booking is confirmed',
  },
};

@Injectable()
export class EmailTemplateService {
  private readonly compiledCache = new Map<string, HandlebarsTemplateDelegate>();

  render(
    type: NotificationType,
    data: Record<string, string | number | boolean>,
    customSubject?: string,
  ): RenderedEmail {
    const config = TEMPLATE_CONFIG[type];
    if (!config) {
      throw new NotFoundException(`No email template configured for type "${type}"`);
    }

    const template = this.getCompiledTemplate(config.file);
    const context = {
      fullName: 'Cinema Guest',
      expiresInMinutes: 15,
      ...data,
    };

    const html = template(context);
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    return {
      subject: customSubject ?? config.defaultSubject,
      html,
      text,
    };
  }

  private getCompiledTemplate(fileName: string): HandlebarsTemplateDelegate {
    const cached = this.compiledCache.get(fileName);
    if (cached) {
      return cached;
    }

    const workspacePath = path.resolve(
      process.cwd(),
      'libs/modules/notifications/src/lib/templates',
      fileName,
    );
    const localPath =
      typeof __dirname !== 'undefined' ? path.resolve(__dirname, 'templates', fileName) : workspacePath;
    const targetPath = fs.existsSync(workspacePath) ? workspacePath : localPath;

    const source = fs.readFileSync(targetPath, 'utf8');
    const compiled = Handlebars.compile(source);
    this.compiledCache.set(fileName, compiled);
    return compiled;
  }
}
