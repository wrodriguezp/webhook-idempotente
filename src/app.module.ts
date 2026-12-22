import { Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateOrders1798000000000 } from './migrations/1798000000000-create-orders.js';
import { CreateWebhookEvents1798000000001 } from './migrations/1798000000001-create-webhook-events.js';
import { Order } from './orders/order.entity.js';
import { WebhookEvent } from './webhooks/webhook-event.entity.js';
import { WebhooksModule } from './webhooks/webhooks.module.js';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.getOrThrow<string>('DATABASE_URL'),
        entities: [Order, WebhookEvent],
        migrations: [
          CreateOrders1798000000000,
          CreateWebhookEvents1798000000001,
        ],
        migrationsRun: true,
      }),
    }),
    WebhooksModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({ whitelist: true, transform: true }),
    },
  ],
})
export class AppModule {}
