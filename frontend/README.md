# Tienda en línea · frontend (MIS 705, proyecto final)

React 19 + Vite + TypeScript, con el estilo visual del *Blog Web Artisan* (Flexoki Light):
`src/styles.css` es la hoja del blog sin cambios de fondo y `src/shop.css` agrega los componentes de la tienda.

Solo habla HTTP/JSON con el backend: Vite reenvía `/api` a `http://localhost:3000`.

```bash
# terminal 1
cd ../backend && npm start
# terminal 2
npm install
npm run dev     # http://localhost:5173
```

Qué muestra cada sección:

| Sección | Patrón que se ve |
|---|---|
| Catálogo + carrito → «Hacer pedido» | Facade (una llamada), Builder (carrito vacío → 400), Adapter (más de Bs 5.000 → 402) |
| Pedidos · Enviar / Cancelar | State: transiciones válidas o 409 |
| Reporte de ventas | Observer (`SalesReport`) |
| Notificaciones enviadas | Observer + Factory Method (canal email o SMS) |
| Sección oscura | Resumen de los seis patrones |
