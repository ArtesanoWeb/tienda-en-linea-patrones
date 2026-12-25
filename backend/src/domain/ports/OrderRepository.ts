import type { Order } from "../order/Order.ts";

/** Contrato de persistencia (DIP): el dominio lo define, la infraestructura lo implementa. */
export interface OrderRepository {
  save(order: Order): void;
  findById(id: string): Order;
  findAll(): Order[];
}
