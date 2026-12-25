# Tienda en línea con patrones de diseño

Proyecto final del módulo MIS 705, *Design Principles and Patterns* (Maestría en Ingeniería de Software Avanzada,
UCB «San Pablo»). Es la estructura base de una aplicación de pedidos: registra productos, procesa órdenes, gestiona el
inventario, notifica al cliente y reporta las ventas.

| Patrón | Tipo | Dónde |
|---|---|---|
| Builder | Creacional | `OrderBuilder` |
| Factory Method | Creacional | `NotifierFactory` y sus fábricas concretas |
| Facade | Estructural | `OrderFacade` |
| Adapter | Estructural | `PaymentAdapter` |
| Observer | Comportamiento | `OrderEventPublisher` |
| State | Comportamiento | `Order` / `OrderState` |

![Arquitectura por capas](docs/diagramas/arquitectura.png)

## Contenido

- [`MISA-M05-PRY-001.pdf`](MISA-M05-PRY-001.pdf): documento del proyecto, con la justificación de cada patrón.
- [`docs/diagramas/`](docs/diagramas/): un diagrama de clases por patrón, el general y el de estados.
- [`backend/`](backend/): API en Node.js 26, TypeScript y Express 5.
- [`frontend/`](frontend/): interfaz en React + Vite.

## Cómo ejecutarlo

```bash
cd backend
npm install
npm test          # 18 pruebas
npm run demo      # recorrido de los seis patrones por consola
npm start         # API en http://localhost:3000/api
```

En otra terminal:

```bash
cd frontend
npm install
npm run dev       # interfaz en http://localhost:5173
```
