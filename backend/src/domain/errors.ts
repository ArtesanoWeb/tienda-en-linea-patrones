/** Errores del dominio: la capa web los traduce a códigos HTTP. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
export class InvalidOrderError extends DomainError {}
export class InvalidProductError extends DomainError {}
export class DuplicateProductError extends DomainError {}
export class InvalidTransitionError extends DomainError {}
export class OutOfStockError extends DomainError {}
export class NotFoundError extends DomainError {}
export class PaymentDeclinedError extends DomainError {}
