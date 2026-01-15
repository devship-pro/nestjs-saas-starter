import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Headers,
  Req,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import type {RawBodyRequest} from '@nestjs/common'
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Request } from 'express';
import { plainToInstance } from 'class-transformer';

import { BillingService } from '../services/billing.service';
import {
  CreateCheckoutDto,
  CheckoutResponseDto,
  CustomerPortalDto,
  CustomerPortalResponseDto,
  SubscriptionResponseDto,
} from '../dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';

@ApiTags('Billing')
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create checkout session' })
  @ApiResponse({ status: 201, description: 'Checkout session created', type: CheckoutResponseDto })
  async createCheckout(
    @Body() createCheckoutDto: CreateCheckoutDto,
    @CurrentUser('email') userEmail: string,
  ): Promise<CheckoutResponseDto> {
    const result = await this.billingService.createCheckoutSession(
      createCheckoutDto.tenantId,
      createCheckoutDto.priceId,
      userEmail,
    );

    return result as CheckoutResponseDto;
  }

  @Post('portal')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create customer portal session (Stripe only)' })
  @ApiResponse({ status: 201, description: 'Portal session created', type: CustomerPortalResponseDto })
  async createPortalSession(
    @Body() customerPortalDto: CustomerPortalDto,
  ): Promise<CustomerPortalResponseDto> {
    return await this.billingService.createCustomerPortalSession(
      customerPortalDto.tenantId,
    );
  }

  @Get('subscription/:tenantId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get subscription for a tenant' })
  @ApiResponse({ status: 200, description: 'Subscription found', type: SubscriptionResponseDto })
  @ApiResponse({ status: 404, description: 'Subscription not found' })
  async getSubscription(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
  ): Promise<SubscriptionResponseDto> {
    const subscription = await this.billingService.getSubscription(tenantId);

    return plainToInstance(SubscriptionResponseDto, subscription, {
      excludeExtraneousValues: true,
    });
  }

  @Get('provider')
  @ApiOperation({ summary: 'Get current payment provider' })
  @ApiResponse({ status: 200, description: 'Current provider name' })
  getProvider(): { provider: string } {
    return { provider: this.billingService.getProviderName() };
  }

@Post('webhook/stripe')
@HttpCode(HttpStatus.OK)
@ApiOperation({ summary: 'Handle Stripe webhooks' })
@ApiResponse({ status: 200, description: 'Webhook processed' })
async handleStripeWebhook(
  @Headers('stripe-signature') signature: string,
  @Req() request: RawBodyRequest<Request>,
): Promise<{ received: boolean }> {
 
  const rawBody = request.rawBody;
  
  if (!rawBody) {
    throw new Error('Raw body not available');
  }

  await this.billingService.getStripeProvider().handleWebhook(signature, rawBody);

  return { received: true };
}

  @Post('webhook/lemonsqueezy')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Handle LemonSqueezy webhooks' })
  @ApiResponse({ status: 200, description: 'Webhook processed' })
  async handleLemonSqueezyWebhook(
    @Headers('x-signature') signature: string,
    @Req() request: RawBodyRequest<Request>,
  ): Promise<{ received: boolean }> {
    const rawBody = request.rawBody;

    if (!rawBody) {
      throw new Error('Raw body not available');
    }

    await this.billingService.getLemonSqueezyProvider().handleWebhook(signature, rawBody.toString());

    return { received: true };
  }
}