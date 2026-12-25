import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, ApiError, type CatalogEntry, type Order, type SalesSummary } from "./api.ts";
import { money, shortId, STATUS } from "./format.ts";
import { PATTERNS } from "./patterns.ts";

type Notice = { kind: "ok" | "error"; text: string; pattern: string } | null;

const DESCRIPTIONS: Record<string, string> = {
  p1: "Switches táctiles, estructura de aluminio y teclas PBT. Para escribir muchas horas sin cansarse.",
  p2: "Sensor preciso, batería para semanas y un diseño que cabe en cualquier mano.",
  p3: "Panel IPS de 27 pulgadas con buena calibración de color. Hay pocas unidades.",
};

export function App() {
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sales, setSales] = useState<SalesSummary>({ orders: 0, total: 0 });
  const [log, setLog] = useState<string[]>([]);
  const [online, setOnline] = useState<boolean | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customer, setCustomer] = useState({ customerId: "cliente-1", street: "Av. Las Américas 450", city: "Tarija" });
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [p, o, s, n] = await Promise.all([api.products(), api.orders(), api.sales(), api.notifications()]);
      setCatalog(p);
      setOrders(o.reverse());
      setSales(s);
      setLog(n);
      setOnline(true);
    } catch {
      setOnline(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, q]) => q > 0)
        .map(([id, quantity]) => ({ entry: catalog.find((c) => c.product.id === id)!, quantity }))
        .filter((l) => l.entry),
    [cart, catalog],
  );
  const cartTotal = cartLines.reduce((s, l) => s + l.quantity * l.entry.product.price, 0);
  const cartCount = cartLines.reduce((s, l) => s + l.quantity, 0);

  const addToCart = (id: string) => setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
  const removeFromCart = (id: string) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) - 1) }));

  /** Ejecuta una acción contra la API y muestra qué patrón respondió. */
  async function run(action: () => Promise<unknown>, ok: string, pattern: string) {
    setBusy(true);
    try {
      await action();
      setNotice({ kind: "ok", text: ok, pattern });
      return true;
    } catch (e) {
      const text = e instanceof ApiError ? e.message : "No se pudo contactar al servidor";
      const who = e instanceof ApiError ? patternForStatus(e.status, pattern) : "Red";
      setNotice({ kind: "error", text, pattern: who });
      return false;
    } finally {
      setBusy(false);
      await refresh();
    }
  }

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    const done = await run(
      () =>
        api.placeOrder({
          customerId: customer.customerId,
          address: { street: customer.street, city: customer.city },
          items: cartLines.map((l) => ({ productId: l.entry.product.id, quantity: l.quantity })),
        }),
      "Pedido pagado y registrado.",
      "Facade · Builder · Adapter · Observer",
    );
    if (done) setCart({});
  }

  return (
    <>
      <a className="skip-link" href="#main">Saltar al contenido</a>

      <header className="site-header">
        <div className="wrap header-inner">
          <a className="brand" href="#main" aria-label="Taller de Pedidos, inicio">
            <span className="brand-mark" aria-hidden="true">TP</span>
            <span className="brand-name">Taller de Pedidos</span>
          </a>
          <nav className="site-nav" aria-label="Navegación principal">
            <a href="#catalogo">Catálogo</a>
            <a href="#pedidos">Pedidos</a>
            <a href="#patrones">Patrones</a>
            <a href="#reporte">Reporte</a>
            <a className="nav-cta" href="#carrito">Carrito · {cartCount}</a>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="wrap hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">Proyecto final · MIS 705 · Design Principles and Patterns</p>
            <h1 id="hero-title">Pedidos que se arman <em>pieza a pieza</em>.</h1>
            <p className="lede">
              Una tienda en línea pequeña, construida por capas y con seis patrones de diseño, cada uno donde
              resuelve un problema real del pedido. Elige productos, haz el pedido y mira cómo responde cada
              patrón.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#catalogo">Ver el catálogo</a>
              <a className="btn btn-ghost" href="#patrones">Los seis patrones</a>
            </div>
            <p className="hero-meta">
              <span>6 patrones</span>
              <span>4 capas</span>
              <span>18 pruebas</span>
            </p>
          </div>

          <aside className="workshop" aria-label="Estado del servidor">
            <div className="workshop-head">
              <span className="status">
                <span className={`status-dot ${online === false ? "is-down" : ""}`} aria-hidden="true"></span>
                {online === false ? "API sin conexión" : "API en línea"}
              </span>
              <span className="mono-label">Express 5</span>
            </div>
            <ul className="workshop-list">
              <li>
                <span className="mono-label">Pedidos registrados</span>
                <p>{orders.length}</p>
              </li>
              <li>
                <span className="mono-label">Ventas (Observer)</span>
                <p>{money(sales.total)}</p>
              </li>
              <li>
                <span className="mono-label">Última notificación</span>
                <p className="workshop-log">{log[0] ?? "Todavía ninguna"}</p>
              </li>
            </ul>
            {online === false && (
              <p className="form-note">Inicia el backend con <code>npm start</code> en la carpeta backend.</p>
            )}
            <a className="text-link" href="#reporte">Ver el reporte <span aria-hidden="true">→</span></a>
          </aside>
        </section>

        <div className="wrap content-grid">
          <section className="posts" id="catalogo" aria-labelledby="catalogo-title">
            <div className="section-head">
              <h2 id="catalogo-title">Catálogo</h2>
              <span className="mono-label">Inventory · stock en vivo</span>
            </div>
            <ol className="post-list">
              {catalog.map(({ product, stock }, i) => {
                const inCart = cart[product.id] ?? 0;
                return (
                  <li className="post" key={product.id}>
                    <span className="post-number" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                    <div className="post-main">
                      <div className="post-meta">
                        <span className={`tag ${stock > 3 ? "tag-blue" : stock > 0 ? "tag-orange" : "tag-red"}`}>
                          {stock > 0 ? `${stock} en stock` : "Agotado"}
                        </span>
                        <span>{product.id}</span>
                      </div>
                      <h3>{product.name}</h3>
                      <p>{DESCRIPTIONS[product.id] ?? "Producto del catálogo."}</p>
                      <div className="product-foot">
                        <span className="price">{money(product.price)}</span>
                        <div className="qty" role="group" aria-label={`Cantidad de ${product.name}`}>
                          <button type="button" onClick={() => removeFromCart(product.id)} disabled={!inCart} aria-label="Quitar uno">−</button>
                          <span aria-live="polite">{inCart}</span>
                          <button type="button" onClick={() => addToCart(product.id)} aria-label="Agregar uno">+</button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
              {catalog.length === 0 && <li className="empty">El catálogo aparece cuando la API responde.</li>}
            </ol>
          </section>

          <aside className="sidebar" aria-label="Carrito">
            <section className="panel" id="carrito">
              <p className="panel-label">Carrito</p>
              {cartLines.length === 0 ? (
                <p>Agrega productos con el botón <strong>+</strong>.</p>
              ) : (
                <ul className="cart-lines">
                  {cartLines.map((l) => (
                    <li key={l.entry.product.id}>
                      <span>{l.quantity} × {l.entry.product.name}</span>
                      <span>{money(l.quantity * l.entry.product.price)}</span>
                    </li>
                  ))}
                  <li className="cart-total">
                    <span>Total</span>
                    <span>{money(cartTotal)}</span>
                  </li>
                </ul>
              )}

              <form className="checkout" onSubmit={placeOrder}>
                <label>
                  <span className="mono-label">Cliente</span>
                  <input value={customer.customerId} onChange={(e) => setCustomer({ ...customer, customerId: e.target.value })} />
                </label>
                <label>
                  <span className="mono-label">Dirección</span>
                  <input value={customer.street} onChange={(e) => setCustomer({ ...customer, street: e.target.value })} />
                </label>
                <label>
                  <span className="mono-label">Ciudad</span>
                  <input value={customer.city} onChange={(e) => setCustomer({ ...customer, city: e.target.value })} />
                </label>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  Hacer pedido
                </button>
                <p className="form-note">
                  Pedidos sobre Bs 5.000 los rechaza la pasarela externa (Adapter). Un carrito vacío lo rechaza el Builder.
                </p>
              </form>
            </section>

            {notice && (
              <section className={`panel panel-note notice notice-${notice.kind}`} role="status">
                <p className="panel-label">{notice.kind === "ok" ? "Listo" : "Rechazado"} · {notice.pattern}</p>
                <blockquote>{notice.text}</blockquote>
              </section>
            )}
          </aside>
        </div>

        <section className="wrap orders" id="pedidos" aria-labelledby="pedidos-title">
          <p className="section-kicker"><span>State · cada estado permite solo sus transiciones</span></p>
          <div className="section-head">
            <h2 id="pedidos-title">Pedidos</h2>
            <span className="mono-label">{orders.length} registrados</span>
          </div>
          {orders.length === 0 ? (
            <p className="empty">Todavía no hay pedidos. Arma uno desde el catálogo.</p>
          ) : (
            <ol className="post-list">
              {orders.map((o) => (
                <li className="post order" key={o.id}>
                  <span className="post-number" aria-hidden="true">{shortId(o.id).slice(0, 2)}</span>
                  <div className="post-main">
                    <div className="post-meta">
                      <span className={`tag ${STATUS[o.status].tag}`}>{STATUS[o.status].label}</span>
                      <span>#{shortId(o.id)}</span>
                      <span>{o.customerId}</span>
                      <span>{o.address.city}</span>
                    </div>
                    <h3>
                      {o.items.map((it) => `${it.quantity} × ${catalog.find((c) => c.product.id === it.productId)?.product.name ?? it.productId}`).join(" · ")}
                    </h3>
                    <div className="product-foot">
                      <span className="price">{money(o.total)}</span>
                      <div className="order-actions">
                        <button className="btn btn-ghost btn-small" disabled={busy}
                          onClick={() => run(() => api.ship(o.id), "Pedido enviado.", "State: PAID → SHIPPED")}>
                          Enviar
                        </button>
                        <button className="btn btn-ghost btn-small" disabled={busy}
                          onClick={() => run(() => api.cancel(o.id), "Pedido cancelado y stock devuelto.", "State → CANCELLED")}>
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="manifesto" id="patrones" aria-labelledby="patrones-title">
          <div className="wrap">
            <div className="manifesto-head">
              <p className="section-kicker section-kicker--light"><span>Seis patrones</span></p>
              <h2 id="patrones-title">Cada uno donde hace falta. <em>Ninguno de adorno.</em></h2>
            </div>
            <div className="principles">
              {PATTERNS.map((p, i) => (
                <article className="principle" key={p.name}>
                  <span className="principle-index">{String(i + 1).padStart(2, "0")} · {p.kind}</span>
                  <h3>{p.name}</h3>
                  <p>{p.text}</p>
                  <code className="principle-where">{p.where}</code>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="wrap newsletter" id="reporte" aria-labelledby="reporte-title">
          <div className="newsletter-inner">
            <div>
              <p className="section-kicker"><span>Observer · SalesReport</span></p>
              <h2 id="reporte-title">{money(sales.total)}</h2>
              <p>
                {sales.orders} {sales.orders === 1 ? "pedido pagado" : "pedidos pagados"}. El reporte se actualiza solo: escucha
                los eventos que publica la fachada, sin que ella sepa que existe.
              </p>
            </div>
            <div>
              <p className="panel-label">Notificaciones enviadas · Factory Method</p>
              <ul className="log">
                {log.length === 0 && <li>Sin notificaciones todavía.</li>}
                {log.slice(0, 6).map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-grid">
            <div className="footer-brand">
              <a className="brand" href="#main">
                <span className="brand-mark" aria-hidden="true">TP</span>
                <span className="brand-name">Taller de Pedidos</span>
              </a>
              <p>Proyecto final del módulo MIS 705. React + Vite en el frente; Express y TypeScript detrás.</p>
            </div>
            <nav className="footer-col" aria-label="Explorar">
              <h3>Explorar</h3>
              <a href="#catalogo">Catálogo</a>
              <a href="#pedidos">Pedidos</a>
              <a href="#patrones">Patrones</a>
              <a href="#reporte">Reporte</a>
            </nav>
            <nav className="footer-col" aria-label="Capas">
              <h3>Capas</h3>
              <span>Web · rutas sin lógica</span>
              <span>Aplicación · OrderFacade</span>
              <span>Dominio · Order, Inventory</span>
              <span>Infraestructura · adaptadores</span>
            </nav>
          </div>
          <div className="footer-bottom">
            <span>© 2026 · Henrique Alvarez Corrales · UCB «San Pablo»</span>
            <span><span className="dot" aria-hidden="true">●</span> SOLID · KISS · DRY · YAGNI</span>
          </div>
        </div>
      </footer>
    </>
  );
}

/** Qué parte del diseño rechazó la acción, según el código HTTP. */
function patternForStatus(status: number, fallback: string): string {
  if (status === 402) return "Adapter · pago rechazado";
  if (status === 400) return "Builder · pedido inválido";
  if (status === 409) return "State / Inventory";
  if (status === 404) return "Repositorio";
  return fallback;
}
