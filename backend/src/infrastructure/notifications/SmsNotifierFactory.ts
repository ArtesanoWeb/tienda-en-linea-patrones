import type { Notifier } from "../../domain/ports/Notifier.ts";
import { NotifierFactory } from "../../domain/ports/NotifierFactory.ts";
import { SmsNotifier } from "./SmsNotifier.ts";

/** PATRÓN FACTORY METHOD · Creador concreto. */
export class SmsNotifierFactory extends NotifierFactory {
  constructor(private readonly output?: (line: string) => void) {
    super();
  }

  protected createNotifier(): Notifier {
    return new SmsNotifier(this.output);
  }
}
