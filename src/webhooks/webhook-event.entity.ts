import { Entity, PrimaryColumn } from 'typeorm';

@Entity('webhook_events')
export class WebhookEvent {
  @PrimaryColumn({ name: 'event_id', type: 'text' })
  eventId: string;
}
