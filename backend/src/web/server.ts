/** Punto de entrada: lee la configuración del entorno y abre el puerto. */
import { createApp } from "./app.ts";

const port = Number(process.env.PORT ?? 3000);
const channel = process.env.NOTIFIER === "sms" ? "sms" : "email";

// La pasarela simulada rechaza cobros de más de Bs 5.000, para poder mostrar el camino de error.
createApp({ channel, paymentLimitCents: 500_000 }).listen(port, () => {
  console.log(`Tienda en http://localhost:${port}/api (notificaciones por ${channel})`);
});
