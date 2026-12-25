import type { OrderEvent } from "../domain/events/OrderEvent.ts";
import type { OrderObserver } from "../domain/events/OrderObserver.ts";

/**
 * PATRÓN OBSERVER · Sujeto.
 * El emisor (OrderFacade) no conoce a los interesados: solo publica.
 */
export class OrderEventPublisher {
  private observers: OrderObserver[] = [];

  subscribe(observer: OrderObserver): void {
    this.observers.push(observer);
  }

  unsubscribe(observer: OrderObserver): void {
    this.observers = this.observers.filter((o) => o !== observer);
  }

  publish(event: OrderEvent): void {
    this.observers.forEach((o) => o.update(event));
  }
}
