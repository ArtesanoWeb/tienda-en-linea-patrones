import { BaseState } from "./BaseState.ts";

/** PATRÓN STATE · Estado final: ya no admite acciones. */
export class ShippedState extends BaseState {
  readonly name = "SHIPPED" as const;
}
