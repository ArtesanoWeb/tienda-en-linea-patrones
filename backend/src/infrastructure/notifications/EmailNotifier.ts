import type { Notifier } from "../../domain/ports/Notifier.ts";

/** PATRÓN FACTORY METHOD · Producto concreto (simulado). */
export class EmailNotifier implements Notifier {
  constructor(private readonly output: (line: string) => void = console.log) {}

  send(message: string): void {
    this.output(`[email] ${message}`);
  }
}
