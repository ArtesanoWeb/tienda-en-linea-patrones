import type { OrderEvent } from "../domain/events/OrderEvent.ts";
import type { OrderObserver } from "../domain/events/OrderObserver.ts";
import type { NotifierFactory } from "../domain/ports/NotifierFactory.ts";

/**
 * PATRÓN OBSERVER · Observador concreto que avisa al cliente.
 * Usa el Factory Method: solo conoce la fábrica abstracta, no el canal concreto.
 */
export class NotificationObserver implements OrderObserver {
  constructor(private readonly factory: NotifierFactory) {}

  update(event: OrderEvent): void {
    this.factory.notify(event);
  }
}
