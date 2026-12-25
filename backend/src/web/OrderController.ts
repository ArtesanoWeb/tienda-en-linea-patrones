import { Router, type NextFunction, type Request, type Response } from "express";
import {
  DomainError,
  DuplicateProductError,
  InvalidProductError,
  InvalidOrderError,
  InvalidTransitionError,
  NotFoundError,
  OutOfStockError,
  PaymentDeclinedError,
} from "../domain/errors.ts";
import type { Container } from "../container.ts";
import { parseCart, parseProduct, parseQuantity } from "./requests.ts";

/**
 * Rutas HTTP sin lógica de negocio (SRP): los pedidos delegan en OrderFacade,
 * el catálogo en Inventory y el reporte en SalesReport.
 */
export function orderRoutes({ facade, inventory, salesReport, notifications }: Container): Router {
  const router = Router();

  router.get("/products", (_req, res) => {
    res.json(inventory.listProducts());
  });

  router.post("/products", (req, res) => {
    const { product, stock } = parseProduct(req.body);
    inventory.register(product, stock);
    res.status(201).json({ product, stock });
  });

  router.post("/products/:id/restock", (req, res) => {
    inventory.restock(req.params.id, parseQuantity(req.body));
    res.json({ product: inventory.findProduct(req.params.id), stock: inventory.available(req.params.id) });
  });

  router.post("/orders", (req, res) => {
    res.status(201).json(facade.placeOrder(parseCart(req.body)));
  });

  router.get("/orders", (_req, res) => {
    res.json(facade.listOrders());
  });

  router.get("/orders/:id", (req, res) => {
    res.json(facade.findOrder(req.params.id));
  });

  router.post("/orders/:id/ship", (req, res) => {
    res.json(facade.shipOrder(req.params.id));
  });

  router.post("/orders/:id/cancel", (req, res) => {
    res.json(facade.cancelOrder(req.params.id));
  });

  router.get("/reports/sales", (_req, res) => {
    res.json(salesReport.summary());
  });

  router.get("/notifications", (_req, res) => {
    res.json(notifications.slice(0, 20));
  });

  return router;
}

const STATUS: [new (...args: never[]) => DomainError, number][] = [
  [NotFoundError, 404],
  [InvalidOrderError, 400],
  [InvalidProductError, 400],
  [DuplicateProductError, 409],
  [InvalidTransitionError, 409],
  [OutOfStockError, 409],
  [PaymentDeclinedError, 402],
];

/** Traduce los errores del dominio a códigos HTTP. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const match = STATUS.find(([type]) => err instanceof type);
  if (match) {
    res.status(match[1]).json({ error: (err as Error).message });
    return;
  }
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: "El cuerpo de la petición no es JSON válido" });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Error interno" });
}
