import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { OrderEventPublisher } from "../src/application/OrderEventPublisher.ts";
import { createContainer } from "../src/container.ts";
import {
  DuplicateProductError,
  InvalidOrderError,
  InvalidProductError,
  InvalidTransitionError,
  OutOfStockError,
  PaymentDeclinedError,
} from "../src/domain/errors.ts";
import type { OrderEvent } from "../src/domain/events/OrderEvent.ts";
import { Inventory } from "../src/domain/inventory/Inventory.ts";
import { OrderBuilder } from "../src/domain/order/OrderBuilder.ts";
import { SmsNotifierFactory } from "../src/infrastructure/notifications/SmsNotifierFactory.ts";
import { ExternalPaymentApi } from "../src/infrastructure/payments/ExternalPaymentApi.ts";
import { PaymentAdapter } from "../src/infrastructure/payments/PaymentAdapter.ts";

const address = { street: "Calle 1", city: "Tarija" };
const newOrder = () =>
  new OrderBuilder().forCustomer("c1").addItem({ productId: "p1", quantity: 2, unitPrice: 10 }).shipTo(address).build();

describe("Builder", () => {
  it("crea un pedido completo en estado PENDING", () => {
    const order = newOrder();
    assert.equal(order.status, "PENDING");
    assert.equal(order.total(), 20);
  });

  it("rechaza un pedido sin líneas, sin cliente o sin dirección", () => {
    assert.throws(() => new OrderBuilder().forCustomer("c1").shipTo(address).build(), InvalidOrderError);
    assert.throws(() => new OrderBuilder().addItem({ productId: "p", quantity: 1, unitPrice: 1 }).shipTo(address).build(), InvalidOrderError);
    assert.throws(() => new OrderBuilder().forCustomer("c1").addItem({ productId: "p", quantity: 1, unitPrice: 1 }).build(), InvalidOrderError);
  });
});

describe("Builder: cantidades", () => {
  it("rechaza cantidades que no son enteros positivos", () => {
    for (const quantity of [0, -1, 1.5, NaN]) {
      assert.throws(() => new OrderBuilder().addItem({ productId: "p", quantity, unitPrice: 1 }), InvalidOrderError);
    }
  });
});

describe("Inventario", () => {
  const setup = () => {
    const inventory = new Inventory();
    inventory.register({ id: "a", name: "A", price: 5 }, 10);
    return inventory;
  };

  it("registra y repone productos", () => {
    const inventory = setup();
    inventory.restock("a", 5);
    assert.equal(inventory.available("a"), 15);
  });

  it("rechaza productos duplicados o con datos inválidos", () => {
    const inventory = setup();
    assert.throws(() => inventory.register({ id: "a", name: "Otro", price: 1 }, 1), DuplicateProductError);
    assert.throws(() => inventory.register({ id: "b", name: "B", price: 0 }, 1), InvalidProductError);
    assert.throws(() => inventory.register({ id: "b", name: "B", price: 1 }, -1), InvalidProductError);
    assert.throws(() => inventory.restock("a", 0), InvalidProductError);
  });

  it("suma las líneas repetidas de un producto al reservar", () => {
    const inventory = setup();
    const line = { productId: "a", quantity: 6, unitPrice: 5 };
    assert.throws(() => inventory.reserve([line, line]), OutOfStockError);
    assert.equal(inventory.available("a"), 10);
  });
});

describe("State", () => {
  it("sigue el camino PENDING → PAID → SHIPPED", () => {
    const order = newOrder();
    order.pay();
    assert.equal(order.status, "PAID");
    order.ship();
    assert.equal(order.status, "SHIPPED");
  });

  it("no permite enviar sin pagar ni actuar sobre un estado final", () => {
    const order = newOrder();
    assert.throws(() => order.ship(), InvalidTransitionError);
    order.cancel();
    assert.equal(order.status, "CANCELLED");
    assert.throws(() => order.pay(), InvalidTransitionError);
  });
});

describe("Adapter", () => {
  it("convierte el monto a centavos y traduce la respuesta", () => {
    let received = 0;
    const api = new ExternalPaymentApi(1000);
    const spy = Object.assign(Object.create(api), {
      makePayment: (cents: number) => ((received = cents), api.makePayment(cents)),
    });
    const result = new PaymentAdapter(spy).charge(9.99);
    assert.equal(received, 999);
    assert.equal(result.ok, true);
    assert.equal(new PaymentAdapter(api).charge(10.01).ok, false);
  });
});

describe("Factory Method", () => {
  it("la fábrica concreta decide el canal", () => {
    const lines: string[] = [];
    new SmsNotifierFactory((l) => lines.push(l)).notify({ type: "ORDER_PAID", order: newOrder() });
    assert.match(lines[0]!, /^\[sms\] Pedido .+: ORDER_PAID$/);
  });
});

describe("Observer", () => {
  it("notifica a todos los suscritos y deja de notificar al que se desuscribe", () => {
    const publisher = new OrderEventPublisher();
    const a: OrderEvent[] = [];
    const b: OrderEvent[] = [];
    const obsB = { update: (e: OrderEvent) => b.push(e) };
    publisher.subscribe({ update: (e) => a.push(e) });
    publisher.subscribe(obsB);
    publisher.publish({ type: "ORDER_PAID", order: newOrder() });
    publisher.unsubscribe(obsB);
    publisher.publish({ type: "ORDER_SHIPPED", order: newOrder() });
    assert.equal(a.length, 2);
    assert.equal(b.length, 1);
  });
});

describe("Facade (caso de uso completo)", () => {
  const setup = () => {
    const lines: string[] = [];
    return { ...createContainer({ output: (l) => lines.push(l), paymentLimitCents: 500_000 }), lines };
  };

  it("hace el pedido: reserva stock, cobra, notifica y suma al reporte", () => {
    const { facade, inventory, salesReport, lines } = setup();
    const order = facade.placeOrder({ customerId: "c1", address, items: [{ productId: "p1", quantity: 2 }] });
    assert.equal(order.status, "PAID");
    assert.equal(inventory.available("p1"), 8);
    assert.deepEqual(salesReport.summary(), {
      orders: 1,
      total: 700,
      products: [{ productId: "p1", units: 2, total: 700 }],
    });
    assert.match(lines[0]!, /^\[email\]/);
  });

  it("si el pago se rechaza, libera el stock", () => {
    const { facade, inventory } = setup();
    assert.throws(
      () => facade.placeOrder({ customerId: "c1", address, items: [{ productId: "p3", quantity: 3 }] }),
      PaymentDeclinedError,
    );
    assert.equal(inventory.available("p3"), 3);
  });

  it("no reserva si falta stock", () => {
    const { facade, inventory } = setup();
    assert.throws(
      () => facade.placeOrder({ customerId: "c1", address, items: [{ productId: "p1", quantity: 1 }, { productId: "p3", quantity: 99 }] }),
      OutOfStockError,
    );
    assert.equal(inventory.available("p1"), 10);
  });

  it("cancelar un pedido pagado devuelve el stock y descuenta del reporte", () => {
    const { facade, inventory, salesReport } = setup();
    const order = facade.placeOrder({ customerId: "c1", address, items: [{ productId: "p2", quantity: 5 }] });
    facade.cancelOrder(order.id);
    assert.equal(inventory.available("p2"), 25);
    assert.deepEqual(salesReport.summary(), { orders: 0, total: 0, products: [] });
  });
});
