/** Los seis patrones del proyecto, tal como figuran en el documento MISA-M05-PRY-001. */
export const PATTERNS = [
  { name: "Builder", kind: "Creacional", where: "OrderBuilder", text: "Arma el pedido paso a paso y lo valida en build(): nunca nace incompleto." },
  { name: "Factory Method", kind: "Creacional", where: "NotifierFactory", text: "Cada fábrica decide el canal (email o SMS) sin que el observador conozca la clase concreta." },
  { name: "Facade", kind: "Estructural", where: "OrderFacade", text: "Una sola entrada para hacer, enviar y cancelar pedidos; orquesta cinco subsistemas." },
  { name: "Adapter", kind: "Estructural", where: "PaymentAdapter", text: "Traduce PaymentGateway a la API de pagos externa, que cobra en centavos." },
  { name: "Observer", kind: "Comportamiento", where: "OrderEventPublisher", text: "Publica cada evento del pedido; notificaciones y reporte reaccionan sin acoplarse." },
  { name: "State", kind: "Comportamiento", where: "Order · OrderState", text: "Cada estado permite solo sus transiciones; enviar sin pagar se rechaza." },
] as const;
