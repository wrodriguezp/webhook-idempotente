import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { PaymentWebhookDto } from './payment-webhook.dto.js';
import { WebhooksService } from './webhooks.service.js';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Post('payments')
  @HttpCode(200)
  handlePayment(@Body() dto: PaymentWebhookDto) {
    return this.webhooksService.handlePayment(dto);
  }
}
