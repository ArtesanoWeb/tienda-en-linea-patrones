import type { Address } from "./Address.ts";
import type { OrderItem } from "./OrderItem.ts";
import type { OrderState, OrderStatus } from "./states/OrderState.ts";

/**
 * PATRÓN STATE · Contexto.
 * Order no tiene ningún `if (status === ...)`: delega cada acción en su estado.
 * Se crea solo a través de OrderBuilder (patrón Builder).
 */
export class Order {
  private state: OrderState;

  constructor(
    readonly id: string,
    readonly customerId: string,
    readonly items: readonly OrderItem[],
    readonly address: Address,
    initialState: OrderState,
  ) {
    this.state = initialState;
  }

  get status(): OrderStatus {
    return this.state.name;
  }

  pay(): void {
    this.state.pay(this);
  }
  ship(): void {
    this.state.ship(this);
  }
  cancel(): void {
    this.state.cancel(this);
  }

  /** Lo llaman los estados concretos para hacer la transición. */
  setState(state: OrderState): void {
    this.state = state;
  }

  total(): number {
    return this.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  }

  toJSON() {
    return {
      id: this.id,
      customerId: this.customerId,
      items: this.items,
      address: this.address,
      status: this.status,
      total: this.total(),
    };
  }
}
