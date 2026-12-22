import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource, EntityManager } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { Order } from '../src/orders/order.entity.js';

describe('POST /webhooks/payments', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  // Cada prueba usa un cliente nuevo, así no hay que vaciar tablas
  const newEvent = (clientId: string = randomUUID()) => ({
    eventId: `evt_${randomUUID()}`,
    clientId,
    amount: '1500.50',
    currency: 'USD',
  });
  const send = (event: object) =>
    request(app.getHttpServer()).post('/webhooks/payments').send(event);
  const countOrders = (clientId: string) =>
    dataSource.getRepository(Order).countBy({ clientId });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    // Un solo puerto abierto para que las llamadas simultáneas lo compartan
    await app.listen(0);
    dataSource = app.get(DataSource);
  });

  afterAll(() => app.close());

  it('crea la orden con los datos del pago', async () => {
    const event = newEvent();
    await send(event).expect(200, { status: 'processed' });

    const orders = await dataSource
      .getRepository(Order)
      .findBy({ clientId: event.clientId });
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ amount: '1500.50', currency: 'USD' });
  });

  it('un reintento del proveedor no duplica la orden', async () => {
    const event = newEvent();
    await send(event).expect(200);
    const retry = await send(event).expect(200);

    expect(await countOrders(event.clientId)).toBe(1);
    expect(retry.body).toEqual({ status: 'duplicate' });
  });

  it('20 llamadas simultáneas del mismo evento crean una sola orden', async () => {
    // Abre todas las conexiones del pool antes de partir. Si no, la primera
    // llamada puede terminar sola y la prueba pasa sin concurrencia real.
    await Promise.all(
      Array.from({ length: 10 }, () =>
        dataSource.query('SELECT pg_sleep(0.1)'),
      ),
    );

    const event = newEvent();
    const responses = await Promise.all(
      Array.from({ length: 20 }, () => send(event)),
    );

    expect(await countOrders(event.clientId)).toBe(1);
    expect(responses.every((r) => r.status === 200)).toBe(true);
    expect(responses.filter((r) => r.body.status === 'processed')).toHaveLength(
      1,
    );
  });

  it('dos pagos distintos con los mismos datos crean dos órdenes', async () => {
    const clientId = randomUUID();
    await send(newEvent(clientId)).expect(200);
    await send(newEvent(clientId)).expect(200);

    expect(await countOrders(clientId)).toBe(2);
  });

  it('si falla la creación de la orden, el reintento la puede crear', async () => {
    const event = newEvent();
    const insert = vi
      .spyOn(EntityManager.prototype, 'insert')
      .mockRejectedValueOnce(new Error('falla simulada'));
    try {
      await send(event).expect(500);
    } finally {
      insert.mockRestore();
    }
    expect(await countOrders(event.clientId)).toBe(0);

    await send(event).expect(200, { status: 'processed' });
    expect(await countOrders(event.clientId)).toBe(1);
  });

  it.each(['0', '-10', '10.999', 'abc'])(
    'rechaza el monto inválido %s',
    async (amount) => {
      const event = { ...newEvent(), amount };
      await send(event).expect(400);
      expect(await countOrders(event.clientId)).toBe(0);
    },
  );
});
