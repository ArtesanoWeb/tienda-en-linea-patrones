/** Cliente HTTP mínimo de la API del backend (/api se reenvía a Express). */

export interface Product {
  id: string;
  name: string;
  price: number;
}
export interface CatalogEntry {
  product: Product;
  stock: number;
}
export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "CANCELLED";
export interface Order {
  id: string;
  customerId: string;
  items: { productId: string; quantity: number; unitPrice: number }[];
  address: { street: string; city: string };
  status: OrderStatus;
  total: number;
}
export interface SalesSummary {
  orders: number;
  total: number;
}
export interface Cart {
  customerId: string;
  address: { street: string; city: string };
  items: { productId: string; quantity: number }[];
}

/** Error con el código HTTP y el mensaje que devolvió el dominio. */
export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? `Error ${res.status}`);
  return body as T;
}

export const api = {
  products: () => request<CatalogEntry[]>("/products"),
  orders: () => request<Order[]>("/orders"),
  sales: () => request<SalesSummary>("/reports/sales"),
  notifications: () => request<string[]>("/notifications"),
  placeOrder: (cart: Cart) => request<Order>("/orders", { method: "POST", body: JSON.stringify(cart) }),
  ship: (id: string) => request<Order>(`/orders/${id}/ship`, { method: "POST" }),
  cancel: (id: string) => request<Order>(`/orders/${id}/cancel`, { method: "POST" }),
};
