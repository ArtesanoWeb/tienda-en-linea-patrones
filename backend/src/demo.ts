/**
 * Recorrido por consola de los seis patrones, para la defensa:  npm run demo
 */
import { createContainer } from "./container.ts";
import { DomainError } from "./domain/errors.ts";

const { facade, inventory, salesReport } = createContainer({ channel: "sms", paymentLimitCents: 500_000 });
const address = { street: "Av. Libertador 123", city: "Tarija" };
const step = (title: string) => console.log(`\n— ${title}`);
const attempt = (fn: () => void) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof DomainError) console.log(`  ✗ ${e.name}: ${e.message}`);
    else throw e;
  }
};

step("Inventario: registrar y reponer un producto");
inventory.register({ id: "p4", name: "Webcam HD", price: 280 }, 2);
inventory.restock("p4", 5);
console.log(`  ✓ p4 registrado · stock ${inventory.available("p4")}`);

step("Facade + Builder + Adapter + Observer: hacer un pedido");
const order = facade.placeOrder({ customerId: "c-1", address, items: [{ productId: "p1", quantity: 2 }, { productId: "p2", quantity: 1 }] });
console.log(`  ✓ pedido ${order.id} · total ${order.total()} · estado ${order.status}`);
console.log(`  stock p1: ${inventory.available("p1")}`);

step("State: enviar y luego intentar cancelar un pedido enviado");
facade.shipOrder(order.id);
console.log(`  ✓ estado ${facade.findOrder(order.id).status}`);
attempt(() => facade.cancelOrder(order.id));

step("Adapter: la API externa rechaza un monto alto y se libera el stock");
console.log(`  stock p3 antes: ${inventory.available("p3")}`);
attempt(() => facade.placeOrder({ customerId: "c-2", address, items: [{ productId: "p3", quantity: 3 }] }));
console.log(`  stock p3 después: ${inventory.available("p3")}`);

step("Builder: un pedido sin líneas no se puede construir");
attempt(() => facade.placeOrder({ customerId: "c-3", address, items: [] }));

step("Observer: cancelar un pedido pagado actualiza el reporte");
const second = facade.placeOrder({ customerId: "c-4", address, items: [{ productId: "p2", quantity: 3 }] });
console.log(`  reporte: ${JSON.stringify(salesReport.summary())}`);
facade.cancelOrder(second.id);
console.log(`  reporte: ${JSON.stringify(salesReport.summary())}`);
