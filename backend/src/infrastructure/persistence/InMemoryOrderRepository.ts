import { NotFoundError } from "../../domain/errors.ts";
import type { Order } from "../../domain/order/Order.ts";
import type { OrderRepository } from "../../domain/ports/OrderRepository.ts";

/** Implementación en memoria (YAGNI: no hace falta base de datos para la estructura base). */
export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();

  save(order: Order): void {
    this.orders.set(order.id, order);
  }

  findById(id: string): Order {
    const order = this.orders.get(id);
    if (!order) throw new NotFoundError(`Pedido ${id} no existe`);
    return order;
  }

  findAll(): Order[] {
    return [...this.orders.values()];
  }
}
