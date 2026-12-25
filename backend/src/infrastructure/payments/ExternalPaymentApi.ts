import { randomUUID } from "node:crypto";

export interface ApiResponse {
  readonly id: string;
  readonly status: "APPROVED" | "DECLINED";
}

/**
 * PATRÓN ADAPTER · Adaptee.
 * Simula la API de un proveedor externo: cobra en centavos y responde con su propio formato.
 * Rechaza montos mayores al límite para poder probar el camino de error.
 */
export class ExternalPaymentApi {
  constructor(private readonly limitCents = 100_000_00) {}

  makePayment(cents: number): ApiResponse {
    return { id: randomUUID(), status: cents <= this.limitCents ? "APPROVED" : "DECLINED" };
  }
}
