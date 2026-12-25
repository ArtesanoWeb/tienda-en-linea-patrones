import type { OrderEvent } from "./OrderEvent.ts";

/** PATRÓN OBSERVER · Observador. */
export interface OrderObserver {
  update(event: OrderEvent): void;
}
