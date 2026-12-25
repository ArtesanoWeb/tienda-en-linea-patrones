import type { Cart } from "../application/OrderFacade.ts";
import { InvalidOrderError, InvalidProductError } from "../domain/errors.ts";
import type { Product } from "../domain/inventory/Product.ts";

/**
 * Convierte el cuerpo de las peticiones en los tipos de la aplicación.
 * Solo revisa la forma de los datos; las reglas de negocio las validan OrderBuilder e Inventory.
 */
type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const isNumber = (value: unknown): value is number => typeof value === "number";

export function parseCart(body: unknown): Cart {
  if (!isObject(body) || !isText(body.customerId)) throw new InvalidOrderError("Falta el cliente");
  const { customerId, address, items } = body;
  if (!isObject(address) || !isText(address.street) || !isText(address.city)) {
    throw new InvalidOrderError("La dirección necesita calle y ciudad");
  }
  if (!Array.isArray(items)) throw new InvalidOrderError("El pedido no tiene líneas");
  return {
    customerId,
    address: { street: address.street, city: address.city },
    items: items.map((line: unknown) => {
      if (!isObject(line) || !isText(line.productId) || !isNumber(line.quantity)) {
        throw new InvalidOrderError("Cada línea necesita producto y cantidad");
      }
      return { productId: line.productId, quantity: line.quantity };
    }),
  };
}

export function parseProduct(body: unknown): { product: Product; stock: number } {
  if (!isObject(body) || !isText(body.id) || !isText(body.name) || !isNumber(body.price) || !isNumber(body.stock)) {
    throw new InvalidProductError("El producto necesita id, nombre, precio y stock");
  }
  return { product: { id: body.id, name: body.name, price: body.price }, stock: body.stock };
}

export function parseQuantity(body: unknown): number {
  if (!isObject(body) || !isNumber(body.quantity)) throw new InvalidProductError("Falta la cantidad");
  return body.quantity;
}
