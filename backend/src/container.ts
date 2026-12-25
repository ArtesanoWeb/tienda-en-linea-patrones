import { NotificationObserver } from "./application/NotificationObserver.ts";
import { OrderEventPublisher } from "./application/OrderEventPublisher.ts";
import { OrderFacade } from "./application/OrderFacade.ts";
import { SalesReport } from "./application/SalesReport.ts";
import { Inventory } from "./domain/inventory/Inventory.ts";
import { EmailNotifierFactory } from "./infrastructure/notifications/EmailNotifierFactory.ts";
import type { NotifierFactory } from "./domain/ports/NotifierFactory.ts";
import { SmsNotifierFactory } from "./infrastructure/notifications/SmsNotifierFactory.ts";
import { InMemoryOrderRepository } from "./infrastructure/persistence/InMemoryOrderRepository.ts";
import { ExternalPaymentApi } from "./infrastructure/payments/ExternalPaymentApi.ts";
import { PaymentAdapter } from "./infrastructure/payments/PaymentAdapter.ts";

export interface ContainerOptions {
  channel?: "email" | "sms";
  output?: (line: string) => void;
  paymentLimitCents?: number;
}

/**
 * Raíz de composición: el único lugar que conoce las clases concretas.
 * Cada objeto se crea una sola vez y se inyecta (por eso no hace falta Singleton).
 */
export function createContainer(options: ContainerOptions = {}) {
  // Bitácora de lo que enviaron los notificadores, para mostrarla en el frontend.
  const notifications: string[] = [];
  const output = (line: string) => {
    notifications.unshift(line);
    (options.output ?? console.log)(line);
  };

  const inventory = new Inventory();
  inventory.register({ id: "p1", name: "Teclado mecánico", price: 350 }, 10);
  inventory.register({ id: "p2", name: "Mouse inalámbrico", price: 120 }, 25);
  inventory.register({ id: "p3", name: "Monitor 27\"", price: 2100 }, 3);

  const factory: NotifierFactory =
    options.channel === "sms" ? new SmsNotifierFactory(output) : new EmailNotifierFactory(output);

  const salesReport = new SalesReport();
  const events = new OrderEventPublisher();
  events.subscribe(new NotificationObserver(factory));
  events.subscribe(salesReport);

  const gateway = new PaymentAdapter(new ExternalPaymentApi(options.paymentLimitCents));
  const facade = new OrderFacade(inventory, new InMemoryOrderRepository(), gateway, events);

  return { facade, inventory, salesReport, notifications };
}

export type Container = ReturnType<typeof createContainer>;
