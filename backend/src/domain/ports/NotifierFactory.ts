import type { OrderEvent } from "../events/OrderEvent.ts";
import type { Notifier } from "./Notifier.ts";

/**
 * PATRÓN FACTORY METHOD · Creador.
 * Está en el dominio para que la aplicación no dependa de la infraestructura (DIP).
 * notify() es común a todos los canales (DRY); cada subclase decide qué Notifier crea.
 */
export abstract class NotifierFactory {
  protected abstract createNotifier(): Notifier; // el método fábrica

  notify(event: OrderEvent): void {
    this.createNotifier().send(`Pedido ${event.order.id}: ${event.type}`);
  }
}
