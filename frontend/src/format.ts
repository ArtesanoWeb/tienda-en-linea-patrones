import type { OrderStatus } from "./api.ts";

export const money = (n: number) =>
  `Bs ${n.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const shortId = (id: string) => id.slice(0, 8);

export const STATUS: Record<OrderStatus, { label: string; tag: string }> = {
  PENDING: { label: "Pendiente", tag: "tag-yellow" },
  PAID: { label: "Pagado", tag: "tag-green" },
  SHIPPED: { label: "Enviado", tag: "tag-cyan" },
  CANCELLED: { label: "Cancelado", tag: "tag-red" },
};
