# Tienda en línea · backend (MIS 705, proyecto final)

Node.js 26 + TypeScript (strict) + Express 5. Seis patrones, uno por archivo y con su rol en el comentario de cabecera.

| Patrón | Dónde |
|---|---|
| Builder | `src/domain/order/OrderBuilder.ts` |
| Factory Method | `src/domain/ports/NotifierFactory.ts`, `src/infrastructure/notifications/*NotifierFactory.ts` |
| Facade | `src/application/OrderFacade.ts` |
| Adapter | `src/infrastructure/payments/PaymentAdapter.ts` |
| Observer | `src/application/OrderEventPublisher.ts`, `NotificationObserver.ts`, `SalesReport.ts` |
| State | `src/domain/order/Order.ts`, `src/domain/order/states/` |

```bash
npm install
npm test        # 18 pruebas
npm run demo    # recorrido de los seis patrones por consola
npm start       # API en http://localhost:3000/api   (NOTIFIER=sms para SMS)
```

Ejemplo (registrar un producto y hacer un pedido):

```bash
curl -X POST localhost:3000/api/products -H 'content-type: application/json' \
  -d '{"id":"p9","name":"Cable HDMI","price":40,"stock":5}'

curl -X POST localhost:3000/api/orders -H 'content-type: application/json' \
  -d '{"customerId":"c1","address":{"street":"Calle 1","city":"Tarija"},"items":[{"productId":"p1","quantity":2}]}'
```

El frontend (React + Vite) está en `../frontend/`.

La documentación y los diagramas están en `../MISA-M05-PRY-001.pdf` y `../docs/diagramas/`.
