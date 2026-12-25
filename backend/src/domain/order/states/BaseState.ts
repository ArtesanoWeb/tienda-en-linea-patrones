import { InvalidTransitionError } from "../../errors.ts";
import type { Order } from "../Order.ts";
import type { OrderState, OrderStatus } from "./OrderState.ts";

/**
 * Comportamiento por defecto: rechazar la acción (DRY).
 * Cada estado concreto sobrescribe solo lo que permite.
 */
export abstract class BaseState implements OrderState {
  abstract readonly name: OrderStatus;

  pay(_order: Order): void {
    this.reject("pagar");
  }
  ship(_order: Order): void {
    this.reject("enviar");
  }
  cancel(_order: Order): void {
    this.reject("cancelar");
  }

  protected reject(action: string): never {
    throw new InvalidTransitionError(`No se puede ${action} un pedido en estado ${this.name}`);
  }
}
