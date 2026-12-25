import { DuplicateProductError, InvalidProductError, NotFoundError, OutOfStockError } from "../errors.ts";
import type { OrderItem } from "../order/OrderItem.ts";
import type { Product } from "./Product.ts";

/** Catálogo y stock. Reserva todo o nada: si falta un producto no toca el stock. */
export class Inventory {
  private readonly products = new Map<string, Product>();
  private stock = new Map<string, number>();

  /** Registra un producto nuevo con su stock inicial (puede ser cero). */
  register(product: Product, initialStock: number): void {
    if (this.products.has(product.id)) throw new DuplicateProductError(`El producto ${product.id} ya existe`);
    if (!Number.isFinite(product.price) || product.price <= 0) {
      throw new InvalidProductError("El precio debe ser mayor que cero");
    }
    if (!Number.isInteger(initialStock) || initialStock < 0) {
      throw new InvalidProductError("El stock inicial debe ser un entero desde cero");
    }
    this.products.set(product.id, product);
    this.stock.set(product.id, initialStock);
  }

  /** Suma unidades a un producto ya registrado. */
  restock(id: string, quantity: number): void {
    this.findProduct(id);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new InvalidProductError("La cantidad a reponer debe ser un entero mayor que cero");
    }
    this.stock.set(id, this.available(id) + quantity);
  }

  findProduct(id: string): Product {
    const product = this.products.get(id);
    if (!product) throw new NotFoundError(`Producto ${id} no existe`);
    return product;
  }

  available(id: string): number {
    return this.stock.get(id) ?? 0;
  }

  listProducts(): { product: Product; stock: number }[] {
    return [...this.products.values()].map((product) => ({ product, stock: this.available(product.id) }));
  }

  /** Descuenta sobre una copia, así un producto repetido en varias líneas se cuenta completo. */
  reserve(items: readonly OrderItem[]): void {
    const next = new Map(this.stock);
    for (const { productId, quantity } of items) {
      const left = (next.get(productId) ?? 0) - quantity;
      if (left < 0) throw new OutOfStockError(`Sin stock suficiente de ${productId}`);
      next.set(productId, left);
    }
    this.stock = next;
  }

  release(items: readonly OrderItem[]): void {
    for (const item of items) this.stock.set(item.productId, this.available(item.productId) + item.quantity);
  }
}
