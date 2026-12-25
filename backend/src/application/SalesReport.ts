import type { OrderEvent } from "../domain/events/OrderEvent.ts";
import type { OrderObserver } from "../domain/events/OrderObserver.ts";

/** Ventas acumuladas de un producto. */
export interface ProductSales {
  readonly productId: string;
  readonly units: number;
  readonly total: number;
}

/** Resumen del reporte: totales y detalle por producto, del más vendido al menos vendido. */
export interface SalesSummary {
  readonly orders: number;
  readonly total: number;
  readonly products: ProductSales[];
}

/** PATRÓN OBSERVER · Observador concreto que acumula las ventas. */
export class SalesReport implements OrderObserver {
  private orders = 0;
  private total = 0;
  private readonly products = new Map<string, ProductSales>();

  update(event: OrderEvent): void {
    if (event.type === "ORDER_PAID") this.record(event, 1);
    else if (event.type === "ORDER_CANCELLED" && event.wasPaid) this.record(event, -1);
  }

  summary(): SalesSummary {
    const products = [...this.products.values()].filter((p) => p.units > 0).sort((a, b) => b.units - a.units);
    return { orders: this.orders, total: this.total, products };
  }

  /** Suma la venta (sign = 1) o la revierte (sign = -1). */
  private record({ order }: OrderEvent, sign: 1 | -1): void {
    this.orders += sign;
    this.total += sign * order.total();
    for (const { productId, quantity, unitPrice } of order.items) {
      const previous = this.products.get(productId) ?? { productId, units: 0, total: 0 };
      this.products.set(productId, {
        productId,
        units: previous.units + sign * quantity,
        total: previous.total + sign * quantity * unitPrice,
      });
    }
  }
}
