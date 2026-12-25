import { PaymentDeclinedError } from "../domain/errors.ts";
import type { Inventory } from "../domain/inventory/Inventory.ts";
import type { Address } from "../domain/order/Address.ts";
import type { Order } from "../domain/order/Order.ts";
import { OrderBuilder } from "../domain/order/OrderBuilder.ts";
import type { OrderRepository } from "../domain/ports/OrderRepository.ts";
import type { PaymentGateway } from "../domain/ports/PaymentGateway.ts";
import type { OrderEventPublisher } from "./OrderEventPublisher.ts";

export interface Cart {
  readonly customerId: string;
  readonly address: Address;
  readonly items: readonly { productId: string; quantity: number }[];
}

/**
 * PATRÓN FACADE.
 * Una sola entrada para el caso de uso del pedido; orquesta Builder, Inventory,
 * PaymentGateway, OrderRepository y OrderEventPublisher.
 * Recibe interfaces por el constructor (DIP). Solo cubre pedidos, para no volverse un God Object.
 */
export class OrderFacade {
  constructor(
    private readonly inventory: Inventory,
    private readonly repo: OrderRepository,
    private readonly gateway: PaymentGateway,
    private readonly events: OrderEventPublisher,
  ) {}

  placeOrder(cart: Cart): Order {
    const order = this.buildOrderFrom(cart);
    this.inventory.reserve(order.items);
    const result = this.gateway.charge(order.total());
    if (!result.ok) {
      this.inventory.release(order.items);
      throw new PaymentDeclinedError("El pago fue rechazado");
    }
    order.pay(); // State: PENDING → PAID
    this.repo.save(order);
    this.events.publish({ type: "ORDER_PAID", order });
    return order;
  }

  shipOrder(id: string): Order {
    const order = this.repo.findById(id);
    order.ship(); // State: PAID → SHIPPED (o error)
    this.repo.save(order);
    this.events.publish({ type: "ORDER_SHIPPED", order });
    return order;
  }

  cancelOrder(id: string): Order {
    const order = this.repo.findById(id);
    const wasPaid = order.status === "PAID";
    order.cancel(); // State: PENDING/PAID → CANCELLED (o error)
    this.inventory.release(order.items);
    this.repo.save(order);
    this.events.publish({ type: "ORDER_CANCELLED", order, wasPaid });
    return order;
  }

  findOrder(id: string): Order {
    return this.repo.findById(id);
  }

  listOrders(): Order[] {
    return this.repo.findAll();
  }

  /** La fachada cumple el papel de Director del Builder. */
  private buildOrderFrom(cart: Cart): Order {
    const builder = new OrderBuilder().forCustomer(cart.customerId).shipTo(cart.address);
    for (const line of cart.items) {
      const product = this.inventory.findProduct(line.productId);
      builder.addItem({ productId: product.id, quantity: line.quantity, unitPrice: product.price });
    }
    return builder.build();
  }
}
