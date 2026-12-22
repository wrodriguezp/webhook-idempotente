import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class PaymentWebhookDto {
  // Identificador que asigna el proveedor. Es el mismo en cada reintento.
  @IsString()
  @IsNotEmpty()
  eventId: string;

  @IsString()
  @IsNotEmpty()
  clientId: string;

  @Matches(/^(?=.*[1-9])\d{1,16}(\.\d{1,2})?$/, {
    message: 'amount debe ser un decimal positivo en texto, como "1500.50"',
  })
  amount: string;

  @Matches(/^[A-Z]{3}$/)
  currency: string;
}
