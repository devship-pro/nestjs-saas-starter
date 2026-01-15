import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsNotEmpty } from 'class-validator';
import { MailService } from '../services/mail.service';

class TestMailDto {
  @ApiProperty({ example: 'test@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'Simo' })
  @IsString()
  @IsNotEmpty()
  name: string;
}

@ApiTags('Mail')
@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('test/welcome')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send test welcome email' })
  @ApiResponse({ status: 200, description: 'Email sent' })
  async testWelcome(@Body() dto: TestMailDto): Promise<{ sent: boolean }> {
    await this.mailService.sendWelcomeEmail(dto.email, dto.name);
    return { sent: true };
  }

  @Post('test/password-reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send test password reset email' })
  @ApiResponse({ status: 200, description: 'Email sent' })
  async testPasswordReset(@Body() dto: TestMailDto): Promise<{ sent: boolean }> {
    await this.mailService.sendPasswordReset(dto.email, dto.name, 'test-token-123');
    return { sent: true };
  }
}