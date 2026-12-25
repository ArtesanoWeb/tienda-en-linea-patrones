import type { Order } from "../Order.ts";
import { BaseState } from "./BaseState.ts";
import { CancelledState } from "./CancelledState.ts";
import { PaidState } from "./PaidState.ts";

/** PATRÓN STATE · Estado concreto inicial: se puede pagar o cancelar. */
export class PendingState extends BaseState {
  readonly name = "PENDING" as const;

  override pay(order: Order): void {
    order.setState(new PaidState());
  }
  override cancel(order: Order): void {
    order.setState(new CancelledState());
  }
}
