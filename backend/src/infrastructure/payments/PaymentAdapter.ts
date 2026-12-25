import type { PaymentGateway, PaymentResult } from "../../domain/ports/PaymentGateway.ts";
import type { ExternalPaymentApi } from "./ExternalPaymentApi.ts";

/**
 * PATRÓN ADAPTER · Adapter.
 * Implementa la interfaz del dominio y traduce la llamada y la respuesta a la API externa.
 */
export class PaymentAdapter implements PaymentGateway {
  constructor(private readonly api: ExternalPaymentApi) {}

  charge(amount: number): PaymentResult {
    const response = this.api.makePayment(Math.round(amount * 100)); // a centavos
    return { ok: response.status === "APPROVED", transactionId: response.id };
  }
}
