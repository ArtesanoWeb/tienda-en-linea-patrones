/** PATRÓN ADAPTER · Target: la interfaz que espera el dominio. */
export interface PaymentGateway {
  charge(amount: number): PaymentResult;
}

export interface PaymentResult {
  readonly ok: boolean;
  readonly transactionId: string;
}
