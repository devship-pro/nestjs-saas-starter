import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as handlebars from 'handlebars';
import * as fs from 'fs';
import * as path from 'path';

export interface SendMailOptions {
  to: string;
  subject: string;
  template: string;
  context: Record<string, any>;
}

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;
  private templates: Map<string, handlebars.TemplateDelegate> = new Map();

  constructor(private readonly configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('mail.host'),
      port: this.configService.get<number>('mail.port'),
      secure: this.configService.get<boolean>('mail.secure', false),
      auth: {
        user: this.configService.get<string>('mail.user'),
        pass: this.configService.get<string>('mail.password'),
      },
    });

    this.loadTemplates();
  }

  private loadTemplates(): void {
    const templatesDir = path.join(process.cwd(), 'src/modules/mail/templates');
    
    const templateFiles = [
      'welcome',
      'email-verification',
      'password-reset',
      'subscription-confirmed',
    ];

    for (const templateName of templateFiles) {
      const templatePath = path.join(templatesDir, `${templateName}.hbs`);
      
      if (fs.existsSync(templatePath)) {
        const templateSource = fs.readFileSync(templatePath, 'utf-8');
        this.templates.set(templateName, handlebars.compile(templateSource));
      }
    }
  }

  private getTemplate(name: string): handlebars.TemplateDelegate {
    const template = this.templates.get(name);
    
    if (!template) {
      throw new Error(`Email template '${name}' not found`);
    }
    
    return template;
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    const template = this.getTemplate(options.template);
    const html = template(options.context);

    await this.transporter.sendMail({
      from: this.configService.get<string>('mail.from'),
      to: options.to,
      subject: options.subject,
      html,
    });
  }

  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    const frontendUrl = this.configService.get<string>('app.frontendUrl');

    await this.sendMail({
      to: email,
      subject: 'Welcome to Our Platform!',
      template: 'welcome',
      context: {
        name,
        loginUrl: `${frontendUrl}/login`,
        year: new Date().getFullYear(),
      },
    });
  }

  async sendEmailVerification(email: string, name: string, token: string): Promise<void> {
    const frontendUrl = this.configService.get<string>('app.frontendUrl');

    await this.sendMail({
      to: email,
      subject: 'Verify Your Email',
      template: 'email-verification',
      context: {
        name,
        verificationUrl: `${frontendUrl}/verify-email?token=${token}`,
        year: new Date().getFullYear(),
      },
    });
  }

  async sendPasswordReset(email: string, name: string, token: string): Promise<void> {
    const frontendUrl = this.configService.get<string>('app.frontendUrl');

    await this.sendMail({
      to: email,
      subject: 'Reset Your Password',
      template: 'password-reset',
      context: {
        name,
        resetUrl: `${frontendUrl}/reset-password?token=${token}`,
        expiresIn: '1 hour',
        year: new Date().getFullYear(),
      },
    });
  }

  async sendSubscriptionConfirmed(
    email: string,
    name: string,
    planName: string,
  ): Promise<void> {
    const frontendUrl = this.configService.get<string>('app.frontendUrl');

    await this.sendMail({
      to: email,
      subject: 'Subscription Confirmed!',
      template: 'subscription-confirmed',
      context: {
        name,
        planName,
        billingUrl: `${frontendUrl}/billing`,
        year: new Date().getFullYear(),
      },
    });
  }
}