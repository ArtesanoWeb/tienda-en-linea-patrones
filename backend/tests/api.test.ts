import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import { createApp } from "../src/web/app.ts";

describe("API HTTP", () => {
  let server: Server;
  let base = "";
  before(() => {
    server = createApp({ output: () => {} }).listen(0);
    base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
  });
  after(() => server.close());

  const post = (path: string, body?: unknown) =>
    fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });

  it("crea, envía y rechaza una transición inválida con 409", async () => {
    const created = await post("/orders", {
      customerId: "c1",
      address: { street: "Calle 1", city: "Tarija" },
      items: [{ productId: "p1", quantity: 1 }],
    });
    assert.equal(created.status, 201);
    const order = (await created.json()) as { id: string; status: string };
    assert.equal(order.status, "PAID");

    assert.equal((await post(`/orders/${order.id}/ship`)).status, 200);
    assert.equal((await post(`/orders/${order.id}/cancel`)).status, 409);
    assert.equal((await fetch(`${base}/orders/no-existe`)).status, 404);
  });

  it("registra un producto, lo repone y lo vende", async () => {
    const product = { id: "p9", name: "Cable HDMI", price: 40, stock: 1 };
    assert.equal((await post("/products", product)).status, 201);
    assert.equal((await post("/products", product)).status, 409);
    const restocked = await post("/products/p9/restock", { quantity: 4 });
    assert.equal(((await restocked.json()) as { stock: number }).stock, 5);

    const cart = { customerId: "c1", address: { street: "Calle 1", city: "Tarija" }, items: [{ productId: "p9", quantity: 3 }] };
    assert.equal((await post("/orders", cart)).status, 201);
    const report = (await (await fetch(`${base}/reports/sales`)).json()) as { products: unknown[] };
    assert.deepEqual(report.products[0], { productId: "p9", units: 3, total: 120 });
  });

  it("responde 400 a los datos inválidos y no toca el stock", async () => {
    const stock = async () => (await fetch(`${base}/products`)).text();
    const before = await stock();
    const address = { street: "Calle 1", city: "Tarija" };
    const invalid = [
      {},
      { customerId: "c1", address },
      { customerId: "c1", address, items: [] },
      { customerId: "c1", address, items: [{ productId: "p2" }] },
      { customerId: "c1", address, items: [{ productId: "p2", quantity: 1.5 }] },
      { customerId: "c1", address: {}, items: [{ productId: "p2", quantity: 1 }] },
    ];
    for (const body of invalid) assert.equal((await post("/orders", body)).status, 400);
    assert.equal((await post("/products", { id: "x" })).status, 400);
    const malformed = await fetch(`${base}/orders`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
    assert.equal(malformed.status, 400);
    assert.equal(await stock(), before);
  });
});
