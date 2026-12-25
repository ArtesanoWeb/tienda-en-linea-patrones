import type { Order } from "../Order.ts";

/**
 * PATRÓN STATE · Estado.
 * Cada estado concreto implementa solo las transiciones válidas;
 * las demás lanzan InvalidTransitionError.
 */
export interface OrderState {
  readonly name: OrderStatus;
  pay(order: Order): void;
  ship(order: Order): void;
  cancel(order: Order): void;
}

export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "CANCELLED";
