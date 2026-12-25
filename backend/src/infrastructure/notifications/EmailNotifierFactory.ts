import type { Notifier } from "../../domain/ports/Notifier.ts";
import { EmailNotifier } from "./EmailNotifier.ts";
import { NotifierFactory } from "../../domain/ports/NotifierFactory.ts";

/** PATRÓN FACTORY METHOD · Creador concreto. */
export class EmailNotifierFactory extends NotifierFactory {
  constructor(private readonly output?: (line: string) => void) {
    super();
  }

  protected createNotifier(): Notifier {
    return new EmailNotifier(this.output);
  }
}
