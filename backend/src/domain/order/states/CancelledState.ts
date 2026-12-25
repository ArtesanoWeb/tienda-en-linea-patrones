import { BaseState } from "./BaseState.ts";

/** PATRÓN STATE · Estado final: ya no admite acciones. */
export class CancelledState extends BaseState {
  readonly name = "CANCELLED" as const;
}
