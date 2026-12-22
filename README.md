# Webhook idempotente

Un proveedor de pagos reintenta un webhook y la misma orden queda registrada dos veces. Este repo reproduce el problema, lo arregla y comprueba el arreglo contra un PostgreSQL real.

NestJS 12 · TypeORM · PostgreSQL · Vitest

## El recorrido está en los commits

1. **Webhook de pagos sin idempotencia:** cada llamada crea una orden.
2. **Pruebas que reproducen la orden duplicada:** fallan. Con 20 llamadas simultáneas del mismo evento quedan 20 órdenes.
3. **Procesar cada evento una sola vez:** las mismas pruebas pasan.

## El arreglo

Está en [`webhooks.service.ts`](src/webhooks/webhooks.service.ts):

- El identificador del evento, que asigna el proveedor, es la clave primaria de `webhook_events`.
- El evento y la orden se guardan en la misma transacción: quedan los dos o ninguno. Si la orden falla, el reintento puede crearla.
- Si el evento ya existe, se responde 200 sin crear nada, para que el proveedor deje de reintentar.

**¿Por qué no basta una transacción que consulte y después inserte?** Porque dos llamadas simultáneas pueden consultar a la vez, no encontrar nada e insertar ambas. Al probar esa variante quedaban 3 o 4 órdenes. La restricción única es la que lo impide.

**La prueba también tuvo que corregirse.** La primera versión de la prueba simultánea dejaba pasar esa variante incorrecta: el pool abría las conexiones de a poco y la primera llamada terminaba sola. Ahora abre las conexiones antes de partir.

## Correrlo

Requiere Node 22, pnpm y PostgreSQL. Si no tienes uno a mano:

```bash
docker run -d --name webhook-demo-db -p 5432:5432 -e POSTGRES_USER=webhook_demo -e POSTGRES_PASSWORD=webhook_demo postgres:18
```

```bash
cp .env.example .env
pnpm install
pnpm test
```

Las migraciones corren solas al iniciar. Para probarlo a mano, inicia la API con `pnpm start` y envía dos veces la misma notificación:

```bash
curl -X POST http://localhost:3000/webhooks/payments -H 'Content-Type: application/json' -d '{"eventId":"evt_1","clientId":"cliente-1","amount":"1500.50","currency":"USD"}'
```

La primera responde `{"status":"processed"}` y la segunda `{"status":"duplicate"}`.

## Qué queda fuera

Es un ejemplo acotado a la idempotencia. En producción faltaría, al menos:

- Verificar la firma del webhook. Sin eso, cualquiera puede crear órdenes.
- Rechazar o alertar si un mismo `eventId` llega con datos distintos.
- Registrar los reintentos y definir cuánto tiempo se guardan los eventos.

NestJS tiene paquetes oficiales para esto (`@nestjs/webhooks` y `@nestjs/idempotency`). Aquí está hecho a mano para que se vea el mecanismo.

Desarrollado con Claude Code.
