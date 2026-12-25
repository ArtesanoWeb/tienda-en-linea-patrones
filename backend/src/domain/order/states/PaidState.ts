import type { Order } from "../Order.ts";
import { BaseState } from "./BaseState.ts";
import { CancelledState } from "./CancelledState.ts";
import { ShippedState } from "./ShippedState.ts";

/** PATRÓN STATE · Estado concreto: pagado, se puede enviar o cancelar. */
export class PaidState extends BaseState {
  readonly name = "PAID" as const;

  override ship(order: Order): void {
    order.setState(new ShippedState());
  }
  override cancel(order: Order): void {
    order.setState(new CancelledState());
  }
}
