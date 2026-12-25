---
titulo: Proyecto final · Tienda en línea con patrones de diseño
subtitulo: Estructura base de una aplicación de pedidos con dos patrones creacionales, dos estructurales y dos de comportamiento
modulo: Módulo 5  ·  MIS 705
modulo_en: Design Principles and Patterns
modulo_corto: MIS 705  ·  Design Principles and Patterns
tipo: Proyecto
codigo: MISA-M05-PRY-001
version: 1.1 · Final
estudiante: Henrique Alvarez Corrales
docente: MSc. Kenji Kawaida Villegas
fecha: 25 de diciembre de 2026
repositorio: https://github.com/ArtesanoWeb/tienda-en-linea-patrones
control_versiones: no
actividad: Proyecto final
anio: 2026
indice: 2
---

# Contexto y objetivo

El proyecto final pide la estructura base de una **aplicación de gestión de pedidos** para una tienda en línea:
registrar productos, procesar órdenes, gestionar el inventario, notificar al usuario y ofrecer reportes de ventas. Debe usar **dos patrones creacionales,
dos estructurales y dos de comportamiento**, respetando los principios SOLID, KISS, DRY y YAGNI vistos en el
módulo. Este documento explica qué patrón se usa, en qué módulo y por qué, con un diagrama de clases por patrón.

El caso central es hacer un pedido. Un cliente arma un carrito, confirma el pedido, paga y espera el
envío. El sistema reserva el stock, cobra a través de una pasarela externa, guarda el pedido y avisa al cliente.

## Alcance

### Dentro del alcance

- Crear, pagar, enviar y cancelar un pedido.
- Registrar productos y reponer su stock.
- Reservar y liberar stock en el inventario.
- Cobrar a través de una API de pagos externa (simulada).
- Notificar al cliente por correo o SMS.
- Reportar las ventas: pedidos, monto total y detalle por producto.

### Fuera del alcance

- Autenticación de usuarios, facturación electrónica y logística real del envío.
- Persistencia en una base de datos: los repositorios son en memoria, detrás de una interfaz.

# Arquitectura general

El backend (Node.js + TypeScript) se organiza en capas. Las **rutas HTTP** de Express no tienen reglas de
negocio: revisan la forma de la petición y delegan. Los pedidos pasan por la capa de **aplicación**, donde vive
`OrderFacade`; el catálogo va directo al inventario. El **dominio** contiene el
pedido, el inventario y los contratos (interfaces) que necesita. La **infraestructura** implementa esos
contratos: repositorios en memoria, el adaptador de pagos y los notificadores con sus fábricas. Las dependencias apuntan
siempre hacia los contratos del dominio, nunca hacia la infraestructura (DIP). El frontend en React solo habla
HTTP/JSON con las rutas; no contiene reglas de negocio (sección 6).

![Figura 1. Arquitectura por capas de la tienda en línea.](docs/diagramas/arquitectura-vertical.png){width=100%}

| Patrón | Tipo | Módulo / capa | Problema que resuelve |
|---|---|---|---|
| Builder | Creacional | Dominio · `OrderBuilder` | Armar un pedido válido paso a paso, sin constructores con muchos parámetros |
| Factory Method | Creacional | Dominio · `NotifierFactory`, con sus fábricas concretas en infraestructura | Elegir el canal de notificación sin que el observador conozca las clases concretas |
| Facade | Estructural | Aplicación · `OrderFacade` | Dar una sola entrada al caso de uso, que coordina cinco subsistemas |
| Adapter | Estructural | Infraestructura · `PaymentAdapter` | Usar una API de pagos externa con otra interfaz sin cambiar el dominio |
| Observer | Comportamiento | Aplicación · `OrderEventPublisher` | Reaccionar a los eventos del pedido sin acoplar al emisor con los interesados |
| State | Comportamiento | Dominio · `Order` / `OrderState` | Permitir o rechazar cada acción según el estado del pedido, sin cadenas de `if` |

: Tabla 1. Los seis patrones, dónde están y qué resuelven. Fuente: elaboración propia.

La Figura 2 muestra cómo se conectan todas las clases. Las secciones siguientes recortan este diagrama para
explicar cada patrón por separado.

![Figura 2. Diagrama de clases general del backend.](docs/diagramas/clases-general.png){width=82%}

# Patrones creacionales

## Builder: armado del pedido

**Problema.** Un pedido tiene cliente, varias líneas, dirección de envío y un estado inicial. Con un
constructor de muchos parámetros es fácil pasar los datos en otro orden o crear un pedido incompleto (por
ejemplo, sin líneas).

**Solución.** `OrderBuilder` recibe los datos paso a paso con métodos encadenables y `build()` valida todo
antes de crear el `Order`. El pedido nace siempre completo y en `PendingState`.

| Rol del patrón | Clase |
|---|---|
| Builder | `OrderBuilder` |
| Producto | `Order` (con sus `OrderItem`) |
| Cliente | `OrderFacade` |

: Tabla 2. Participantes del Builder.

![Figura 3. Builder: OrderBuilder arma el Order paso a paso.](docs/diagramas/patron-builder.png){width=75%}

```typescript
const order = new OrderBuilder()
  .forCustomer(cart.customerId)
  .addItem({ productId: "p1", quantity: 2, unitPrice: 15 })
  .shipTo(cart.address)
  .build();          // lanza un error si faltan cliente, líneas o dirección
```

`addItem()` también rechaza las cantidades que no son enteros mayores que cero.

**Principios.** SRP: la validación del armado vive en el builder, no en `Order` ni en la fachada. KISS: no hay
clase `Director`; con un solo tipo de pedido, la fachada cumple ese papel y un director extra no aportaría nada
(YAGNI).

## Factory Method: canal de notificación

**Problema.** Cuando un pedido cambia, hay que avisar al cliente por correo o por SMS. Si el observador
hiciera `new EmailNotifier()`, quedaría atado a una clase concreta y para sumar un canal habría que editarlo.

**Solución.** `NotifierFactory` es una clase abstracta con el método fábrica `createNotifier()` y un método
común `notify()` que lo usa. Cada subclase decide qué notificador crea. `NotificationObserver` solo conoce la
fábrica abstracta y la interfaz `Notifier`.

| Rol del patrón | Clase |
|---|---|
| Creador | `NotifierFactory` (abstracta) |
| Creadores concretos | `EmailNotifierFactory`, `SmsNotifierFactory` |
| Producto | `Notifier` (interfaz) |
| Productos concretos | `EmailNotifier`, `SmsNotifier` |

: Tabla 3. Participantes del Factory Method.

![Figura 4. Factory Method: cada fábrica concreta crea su notificador.](docs/diagramas/patron-factory-method.png){width=100%}

```typescript
abstract class NotifierFactory {
  protected abstract createNotifier(): Notifier;   // el método fábrica
  notify(e: OrderEvent): void {
    this.createNotifier().send(`Pedido ${e.order.id}: ${e.type}`);
  }
}
class SmsNotifierFactory extends NotifierFactory {
  protected createNotifier(): Notifier { return new SmsNotifier(); }
}
```

**Principios.** OCP: un canal nuevo (WhatsApp, por ejemplo) se agrega con dos clases nuevas, sin tocar las
existentes. DIP: el observador depende de abstracciones; `NotifierFactory` está en el dominio y las fábricas
concretas, en la infraestructura. DRY: el armado del mensaje está una sola vez, en
`notify()`.

# Patrones estructurales

## Facade: una sola entrada al caso de uso

**Problema.** Hacer un pedido requiere armarlo, reservar stock, cobrar, guardarlo y publicar el evento, en ese
orden y deshaciendo la reserva si el cobro falla. Si las rutas HTTP coordinaran todo eso, la lógica de negocio
quedaría repartida en la capa web.

**Solución.** `OrderFacade` ofrece tres operaciones simples (`placeOrder`, `shipOrder`, `cancelOrder`) y
orquesta los subsistemas por dentro. El controlador solo delega.

| Rol del patrón | Clase |
|---|---|
| Facade | `OrderFacade` |
| Subsistemas | `OrderBuilder`, `Inventory`, `OrderRepository`, `PaymentGateway`, `OrderEventPublisher` |
| Cliente | `OrderController` (rutas Express) |

: Tabla 4. Participantes del Facade.

![Figura 5. Facade: OrderFacade coordina los subsistemas del pedido.](docs/diagramas/patron-facade.png){width=82%}

```typescript
placeOrder(cart: Cart): Order {
  const order = this.buildOrderFrom(cart);      // usa OrderBuilder
  this.inventory.reserve(order.items);
  const result = this.gateway.charge(order.total());
  if (!result.ok) {
    this.inventory.release(order.items);
    throw new PaymentDeclinedError("El pago fue rechazado");
  }
  order.pay();                                   // State: PENDING → PAID
  this.repo.save(order);
  this.events.publish({ type: "ORDER_PAID", order });
  return order;
}
```

**Principios.** SRP en la capa web: las rutas no saben de negocio. DIP: la fachada recibe interfaces por el
constructor (`OrderRepository`, `PaymentGateway`). **Riesgo conocido:** una fachada que crece sin control se
vuelve un *God Object*. Por eso solo cubre el caso de uso del pedido; el catálogo
queda fuera, ya que registrar o reponer un producto es una sola llamada a `Inventory` y no hay nada que coordinar.

## Adapter: la API de pagos externa

**Problema.** La pasarela externa expone `makePayment(cents)`, cobra en centavos y devuelve su propio
`ApiResponse`. El dominio espera `charge(amount)` en la moneda de la tienda y un `PaymentResult` propio.
Cambiar el dominio para adaptarse al proveedor lo ataría a él.

**Solución.** `PaymentAdapter` implementa la interfaz del dominio, `PaymentGateway`, y por dentro traduce la
llamada y la respuesta a la API externa.

| Rol del patrón | Clase |
|---|---|
| Target | `PaymentGateway` (interfaz del dominio) |
| Adapter | `PaymentAdapter` |
| Adaptee | `ExternalPaymentApi` |
| Cliente | `OrderFacade` |

: Tabla 5. Participantes del Adapter.

![Figura 6. Adapter: PaymentAdapter traduce PaymentGateway a la API externa.](docs/diagramas/patron-adapter.png){width=85%}

```typescript
class PaymentAdapter implements PaymentGateway {
  constructor(private api: ExternalPaymentApi) {}
  charge(amount: number): PaymentResult {
    const r = this.api.makePayment(Math.round(amount * 100));   // a centavos
    return { ok: r.status === "APPROVED", transactionId: r.id };
  }
}
```

**Principios.** DIP: el dominio define el contrato y la infraestructura se adapta a él. OCP: cambiar de
proveedor es escribir otro adaptador. Se distingue de Decorator en que Adapter **cambia** la interfaz, mientras
que Decorator la mantiene y le suma comportamiento.

# Patrones de comportamiento

## Observer: eventos del pedido

**Problema.** Cuando un pedido se paga, se envía o se cancela, varias partes quieren enterarse: el cliente
debe recibir un aviso y el reporte de ventas debe actualizarse. Si la fachada llamara a cada una directamente,
habría que editarla con cada interesado nuevo.

**Solución.** `OrderEventPublisher` (el sujeto) mantiene una lista de `OrderObserver` y les envía cada
`OrderEvent`. Los observadores se suscriben al iniciar la aplicación.

| Rol del patrón | Clase |
|---|---|
| Sujeto | `OrderEventPublisher` |
| Observador | `OrderObserver` (interfaz) |
| Observadores concretos | `NotificationObserver`, `SalesReport` |
| Mensaje | `OrderEvent` |

: Tabla 6. Participantes del Observer.

![Figura 7. Observer: el publicador notifica a todos los suscriptores.](docs/diagramas/patron-observer.png){width=78%}

```typescript
class OrderEventPublisher {
  private observers: OrderObserver[] = [];
  subscribe(o: OrderObserver) { this.observers.push(o); }
  publish(e: OrderEvent) { this.observers.forEach(o => o.update(e)); }
}
```

**Principios.** OCP: un interesado nuevo (por ejemplo, auditoría) es un observador nuevo, sin tocar la
fachada. Bajo acoplamiento: el emisor no conoce a los receptores. **Combinación:** `NotificationObserver` usa el
Factory Method de la sección 3.2 para elegir el canal. `SalesReport` acumula los pedidos, el monto total y las
unidades vendidas de cada producto, y descuenta los pedidos cancelados.

## State: qué se puede hacer en cada estado

**Problema.** Un pedido no se puede enviar si no está pagado, ni cancelar si ya se envió. Resolverlo con
`if (status === ...)` en cada método de `Order` produce condicionales repetidas que crecen con cada estado
nuevo.

**Solución.** `Order` (el contexto) delega cada acción en su objeto `OrderState`. La clase abstracta
`BaseState` rechaza por defecto las tres acciones con `InvalidTransitionError`. Cada estado concreto
sobrescribe solo las transiciones que permite y cambia el estado del pedido con `setState()`.

| Rol del patrón | Clase |
|---|---|
| Contexto | `Order` |
| Estado | `OrderState` (interfaz) y `BaseState` (comportamiento por defecto) |
| Estados concretos | `PendingState`, `PaidState`, `ShippedState`, `CancelledState` |

: Tabla 7. Participantes del State.

![Figura 8. State: Order delega en su estado actual.](docs/diagramas/patron-state.png){width=88%}

La Figura 9 complementa el diagrama de clases con las transiciones permitidas. `ShippedState` y
`CancelledState` son finales: no sobrescriben nada, así que heredan el rechazo de `BaseState`. Al cancelar,
la fachada devuelve el stock al inventario; el reembolso del pago queda fuera del alcance.

![Figura 9. Transiciones entre los estados del pedido.](docs/diagramas/estados-pedido.png){width=62%}

```typescript
abstract class BaseState implements OrderState {
  pay(_o: Order)    { this.reject("pagar"); }     // por defecto: transición inválida
  ship(_o: Order)   { this.reject("enviar"); }
  cancel(_o: Order) { this.reject("cancelar"); }
}
class PendingState extends BaseState {
  readonly name = "PENDING";
  override pay(o: Order)    { o.setState(new PaidState()); }
  override cancel(o: Order) { o.setState(new CancelledState()); }
}
```

**Principios.** OCP: un estado nuevo (por ejemplo, «Devuelto») es una clase nueva. SRP: cada estado concentra
sus reglas. DRY: el rechazo de las acciones no válidas se escribe una sola vez, en `BaseState`. KISS: los métodos de `Order` quedan de una línea (`this.state.pay(this)`). A diferencia de
Strategy, aquí los propios estados deciden cuál es el siguiente; en Strategy el cliente elige el algoritmo.

# Implementación

El código fuente está publicado en GitHub: [github.com/ArtesanoWeb/tienda-en-linea-patrones](https://github.com/ArtesanoWeb/tienda-en-linea-patrones).

El repositorio tiene el código en dos carpetas. `backend/` usa Node.js 26, TypeScript en modo `strict` y Express 5; la única
dependencia de ejecución es Express y las pruebas usan el *test runner* nativo de Node. `frontend/` usa
React + Vite y consume la API por HTTP. Cada clase de los
diagramas es un archivo con el mismo nombre, y un comentario en su cabecera indica qué rol cumple en qué
patrón.

| Carpeta | Contenido | Patrones |
|---|---|---|
| `src/domain/order` | `Order`, `OrderBuilder`, `OrderItem` y `states/` | Builder, State |
| `src/domain/inventory` | `Inventory`, `Product` | — |
| `src/domain/ports` | `OrderRepository`, `PaymentGateway`, `Notifier`, `NotifierFactory` (contratos) | Target del Adapter, creador y producto del Factory Method |
| `src/domain/events` | `OrderEvent`, `OrderObserver` | Observer |
| `src/application` | `OrderFacade`, `OrderEventPublisher`, `NotificationObserver`, `SalesReport` | Facade, Observer |
| `src/infrastructure` | Repositorio en memoria, `PaymentAdapter`, `ExternalPaymentApi`, notificadores y sus fábricas concretas | Adapter, Factory Method |
| `src/web` | `OrderController` (rutas), `requests` (forma de los datos) y el servidor Express | — |
| `src/container.ts` | Raíz de composición: crea cada objeto una vez y lo inyecta | Reemplaza al Singleton |

: Tabla 8. Organización del código por capas.

### Cómo ejecutarlo

```bash
git clone https://github.com/ArtesanoWeb/tienda-en-linea-patrones.git
cd tienda-en-linea-patrones/backend
npm install
npm test          # 18 pruebas: patrones, inventario y API HTTP
npm run demo      # recorrido por consola de los seis patrones
npm start         # API en http://localhost:3000/api  (NOTIFIER=sms para usar SMS)

cd ../frontend    # en otra terminal
npm install
npm run dev       # interfaz en http://localhost:5173
```

### API HTTP

| Método y ruta | Qué hace | Errores |
|---|---|---|
| `GET /api/products` | Lista el catálogo con su stock | — |
| `POST /api/products` | Registra un producto con su stock inicial | 400 datos inválidos · 409 producto repetido |
| `POST /api/products/:id/restock` | Repone el stock de un producto | 400 cantidad inválida · 404 |
| `POST /api/orders` | Hace el pedido: arma, reserva, cobra, guarda y publica | 400 datos inválidos · 402 pago rechazado · 404 producto inexistente · 409 sin stock |
| `GET /api/orders` | Lista los pedidos | — |
| `GET /api/orders/:id` | Consulta un pedido | 404 |
| `POST /api/orders/:id/ship` | Envía un pedido pagado | 404 · 409 transición inválida |
| `POST /api/orders/:id/cancel` | Cancela y devuelve el stock | 404 · 409 transición inválida |
| `GET /api/reports/sales` | Pedidos, monto total y ventas por producto | — |
| `GET /api/notifications` | Últimas notificaciones enviadas | — |

: Tabla 9. Rutas de la API; los pedidos delegan en `OrderFacade`, el catálogo en `Inventory` y el reporte en `SalesReport`.

La demo (`npm run demo`) registra y repone un producto, y luego muestra cada patrón en acción: un pedido que se paga y se envía; un intento de
cancelar un pedido ya enviado, que State rechaza; un pago que la API externa rechaza y que hace a la
fachada devolver el stock; un pedido sin líneas que el Builder no deja construir; y el reporte de ventas
actualizándose por Observer.

### Frontend

La interfaz permite recorrer el caso de uso completo: elegir productos, hacer el pedido, enviarlo o cancelarlo,
y ver el reporte de ventas y las notificaciones que se envían. Cada respuesta indica qué parte del diseño
actuó. Por ejemplo, un pedido de más de Bs 5.000 lo rechaza la pasarela (Adapter, código 402) y enviar un
pedido ya enviado lo rechaza el estado (State, código 409). El frontend no repite ninguna regla: solo muestra
lo que responde la API. El registro de productos está disponible solo en la API, porque el alcance se centra en el
backend.

![Figura 10. Frontend de la tienda: catálogo, carrito y estado del servidor.](docs/capturas/frontend.png){width=90%}

# Principios aplicados

| Principio | Dónde se aplica |
|---|---|
| SRP | Rutas sin reglas de negocio; `OrderBuilder` valida el armado; cada estado concentra sus reglas |
| OCP | Canales nuevos (Factory Method), observadores nuevos (Observer), estados nuevos (State), proveedores de pago nuevos (Adapter) |
| LSP | Cualquier `Notifier`, `OrderObserver` u `OrderState` reemplaza a otro sin que el cliente note la diferencia |
| ISP | Interfaces pequeñas: `PaymentGateway` y `Notifier` tienen un solo método |
| DIP | La fachada y el observador dependen de interfaces; la infraestructura las implementa |
| KISS | Sin `Director` en Builder; repositorios en memoria; una sola fachada |
| DRY | El mensaje de notificación se arma una vez en `notify()`; el rechazo de transiciones vive en `BaseState` |
| YAGNI | No se agregó base de datos, colas de mensajes ni patrones sin un problema que resolver (sección 8) |

: Tabla 10. Principios de diseño y dónde se aplican. Fuente: elaboración propia.

# Patrones descartados

Aplicar un patrón sin un problema que lo justifique es sobreingeniería. Estos se consideraron y se
descartaron:

| Patrón | Por qué no |
|---|---|
| Singleton | Para tener una sola fachada o un solo publicador basta con crearlos una vez al iniciar e inyectarlos. Un Singleton agrega estado global y dificulta las pruebas |
| Abstract Factory | Solo hay una familia de productos (notificadores); Factory Method alcanza |
| Decorator | No hace falta sumar comportamiento en tiempo de ejecución a los notificadores |
| Strategy | Los descuentos o métodos de pago variables están fuera del alcance |
| Proxy | Sin base de datos real, no hay carga perezosa ni caché que justificarlo |

: Tabla 11. Patrones considerados y descartados.

Se mantienen los seis patrones de la Tabla 1, porque cada uno resuelve un problema concreto del caso de uso del
pedido.

# Conclusiones

- Los seis patrones se concentran en un solo caso de uso, hacer un pedido, y se combinan entre sí: la
  fachada usa el Builder, el Adapter y el Observer; el Observer usa el Factory Method; el Builder entrega el
  pedido en su primer State.
- La interfaz del dominio manda y la infraestructura se adapta (DIP). Gracias a eso, cambiar el proveedor de
  pagos o el canal de notificación no toca el núcleo.
- Las extensiones probables (canales, estados, interesados, proveedores) se agregan con clases nuevas, sin
  modificar las existentes (OCP).
- La implementación en TypeScript confirma el diseño: 18 pruebas automáticas cubren cada patrón, el
  inventario y el caso de uso completo, y las clases de cada patrón aparecen en su diagrama.
- Saber qué patrones **no** usar es parte del diseño: cada patrón agrega clases, y solo se justifica cuando
  esas clases evitan un problema mayor.
