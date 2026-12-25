import { randomUUID } from "node:crypto";
import { InvalidOrderError } from "../errors.ts";
import type { Address } from "./Address.ts";
import { Order } from "./Order.ts";
import type { OrderItem } from "./OrderItem.ts";
import { PendingState } from "./states/PendingState.ts";

/**
 * PATRÓN BUILDER · Builder.
 * Arma el pedido paso a paso y valida todo en build():
 * el Order nace siempre completo y en PendingState.
 * No hay Director: con un solo tipo de pedido, OrderFacade cumple ese papel (KISS/YAGNI).
 */
export class OrderBuilder {
  private customerId?: string;
  private readonly items: OrderItem[] = [];
  private address?: Address;

  forCustomer(id: string): this {
    this.customerId = id;
    return this;
  }

  addItem(item: OrderItem): this {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new InvalidOrderError("La cantidad debe ser un entero mayor que cero");
    }
    this.items.push(item);
    return this;
  }

  shipTo(address: Address): this {
    this.address = address;
    return this;
  }

  build(): Order {
    if (!this.customerId) throw new InvalidOrderError("Falta el cliente");
    if (this.items.length === 0) throw new InvalidOrderError("El pedido no tiene líneas");
    if (!this.address) throw new InvalidOrderError("Falta la dirección de envío");
    return new Order(randomUUID(), this.customerId, [...this.items], this.address, new PendingState());
  }
}
