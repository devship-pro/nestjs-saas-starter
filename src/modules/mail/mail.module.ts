import { Module, Global } from '@nestjs/common';
import { MailService } from './services/mail.service';
import { MailController } from './controllers/mail.controller';

@Global()
@Module({
  controllers:[MailController],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}