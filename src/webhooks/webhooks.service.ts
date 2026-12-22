import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Order } from '../orders/order.entity.js';
import { PaymentWebhookDto } from './payment-webhook.dto.js';
import { WebhookEvent } from './webhook-event.entity.js';

@Injectable()
export class WebhooksService {
  constructor(private readonly dataSource: DataSource) {}

  // El evento y la orden se guardan en la misma transacción: quedan los dos o ninguno.
  handlePayment(dto: PaymentWebhookDto) {
    return this.dataSource.transaction(async (manager) => {
      // INSERT ... ON CONFLICT DO NOTHING. Si otra llamada está insertando el
      // mismo evento, PostgreSQL espera a que termine antes de decidir.
      const inserted = await manager
        .createQueryBuilder()
        .insert()
        .into(WebhookEvent)
        .values({ eventId: dto.eventId })
        .orIgnore()
        .returning('event_id')
        .execute();

      const isNew = inserted.raw.length === 1;
      if (!isNew) {
        // 200 también para el duplicado: así el proveedor deja de reintentar
        return { status: 'duplicate' };
      }

      await manager.insert(Order, {
        clientId: dto.clientId,
        amount: dto.amount,
        currency: dto.currency,
      });
      return { status: 'processed' };
    });
  }
}
