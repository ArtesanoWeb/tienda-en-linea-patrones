import type { Order } from "../order/Order.ts";

export type OrderEventType = "ORDER_PAID" | "ORDER_SHIPPED" | "ORDER_CANCELLED";

/** Mensaje que viaja del sujeto a los observadores. */
export interface OrderEvent {
  readonly type: OrderEventType;
  readonly order: Order;
  /** Solo en ORDER_CANCELLED: si el pedido estaba pagado al cancelarse. */
  readonly wasPaid?: boolean;
}
