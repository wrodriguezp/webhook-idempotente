import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWebhookEvents1798000000001 implements MigrationInterface {
  name = 'CreateWebhookEvents1798000000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    // La clave primaria es la restricción única que impide el duplicado
    await queryRunner.query(`
      CREATE TABLE webhook_events (
        event_id text PRIMARY KEY,
        received_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE webhook_events');
  }
}
