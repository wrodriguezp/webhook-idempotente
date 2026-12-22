import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Order } from '../orders/order.entity.js';
import { PaymentWebhookDto } from './payment-webhook.dto.js';

@Injectable()
export class WebhooksService {
  constructor(private readonly dataSource: DataSource) {}

  async handlePayment(dto: PaymentWebhookDto) {
    await this.dataSource.manager.insert(Order, {
      clientId: dto.clientId,
      amount: dto.amount,
      currency: dto.currency,
    });
    return { status: 'processed' };
  }
}
