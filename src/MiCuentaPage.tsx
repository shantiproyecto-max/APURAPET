import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useAccount } from "./AuthContext";
import PillSelect from "./PillSelect";
import { catalogProducts, type CatalogProduct } from "./productSheetsData";
import { formatDeliveryAddress, formatSoles, parsePriceSoles } from "./checkoutData";
import {
  BellNavIcon,
  CameraBadgeIcon,
  CardNavIcon,
  CheckMiniIcon,
  HeartNavIcon,
  HomeNavIcon,
  LogoutNavIcon,
  OrdersNavIcon,
  PetsNavIcon,
  PinNavIcon,
  ProfileUserIcon,
  ReorderNavIcon,
  Sparks,
  TrashActionIcon,
} from "./AccountIcons";
import {
  DireccionesSection,
  MascotasSection,
  MetodosPagoSection,
  NotificacionesConfigSection,
} from "./MiCuentaSections";
import {
  ORDER_STATUS_META,
  compressAvatarPhotoToDataUrl,
  formatShortDateEs,
  type OrderStatus,
  type SavedOrder,
} from "./accountTypes";
import { updateUserAvatar } from "./accountService";

export type CuentaSection =
  | "dashboard"
  | "pedidos"
  | "mascotas"
  | "favoritos"
  | "direcciones"
  | "metodos-de-pago"
  | "volver-a-comprar"
  | "notificaciones"
  | "configuracion";

type MiCuentaPageProps = {
  section: CuentaSection;
  assetBase: string;
  cartCount: number;
  favoriteIds: string[];
  onCartOpen: () => void;
  onFavoritesOpen: () => void;
  onAddToCart: (product: CatalogProduct, quantity?: number) => void;
  onToggleFavorite: (product: CatalogProduct) => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  navigateToPath: (path: string) => void;
  HeaderComponent: ComponentType<{
    cartCount?: number;
    favoriteCount?: number;
    onCartOpen?: () => void;
    onFavoritesOpen?: () => void;
  }>;
  FooterComponent: ComponentType<{ showNewsletter?: boolean }>;
};

const SECTION_META: Record<
  CuentaSection,
  { breadcrumb: string; title: string; subtitle: string; path: string }
> = {
  dashboard: {
    breadcrumb: "Mi cuenta",
    title: "Mi cuenta",
    subtitle: "Gracias por ser parte de ApuraPet.",
    path: "/mi-cuenta",
  },
  pedidos: {
    breadcrumb: "Mis pedidos",
    title: "Mis pedidos",
    subtitle: "Consulta el estado y detalle de tus pedidos recientes.",
    path: "/mi-cuenta/pedidos",
  },
  mascotas: {
    breadcrumb: "Mis mascotas",
    title: "Mis mascotas",
    subtitle: "Gestiona los perfiles de tus mascotas para recibir recomendaciones a medida.",
    path: "/mi-cuenta/mascotas",
  },
  favoritos: {
    breadcrumb: "Favoritos",
    title: "Mis favoritos",
    subtitle: "Tus productos guardados, siempre a un clic.",
    path: "/mi-cuenta/favoritos",
  },
  direcciones: {
    breadcrumb: "Direcciones",
    title: "Direcciones",
    subtitle: "Gestiona tus direcciones de envío para una compra más rápida y segura.",
    path: "/mi-cuenta/direcciones",
  },
  "metodos-de-pago": {
    breadcrumb: "Métodos de pago",
    title: "Métodos de pago",
    subtitle: "Administra tus tarjetas y otros métodos de pago para una compra más rápida y segura.",
    path: "/mi-cuenta/metodos-de-pago",
  },
  "volver-a-comprar": {
    breadcrumb: "Volver a comprar",
    title: "Volver a comprar",
    subtitle: "Compra nuevamente tus productos sin búsqueda y mantén el cuidado de tu mascota al día.",
    path: "/mi-cuenta/volver-a-comprar",
  },
  notificaciones: {
    breadcrumb: "Notificaciones",
    title: "Notificaciones y configuración",
    subtitle: "Gestiona tus preferencias de alerta, privacidad, datos personales y seguridad.",
    path: "/mi-cuenta/notificaciones",
  },
  configuracion: {
    breadcrumb: "Configuración",
    title: "Notificaciones y configuración",
    subtitle: "Gestiona tus datos de acceso, notificaciones, privacidad y seguridad.",
    path: "/mi-cuenta/configuracion",
  },
};

function GearIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <circle cx="11" cy="11" r="3" />
      <path
        d="M11 3.2v1.6M11 17.2v1.6M4.7 5.8l1.2 1.2M16.1 17l1.2 1.2M3.2 11h1.6M17.2 11h1.6M4.7 16.2 5.9 15M16.1 5l1.2-1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ==================== 1. DASHBOARD PRINCIPAL (MI CUENTA) ==================== */

function DashboardSection({
  assetBase,
  favoriteIds,
  onAddToCart,
  navigateTo,
  navigateToPath,
}: {
  assetBase: string;
  favoriteIds: string[];
  onAddToCart: (product: CatalogProduct, quantity?: number) => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  navigateToPath: (path: string) => void;
}) {
  const { pets, orders } = useAccount();
  const latestOrder = orders[0] ?? null;
  const favProducts = catalogProducts.filter((p) => favoriteIds.includes(p.id)).slice(0, 3);

  const primaryPet = pets[0] ?? null;
  const petRecommendedProduct = useMemo(() => {
    if (!primaryPet) return catalogProducts[0];
    const spTag = primaryPet.species === "Gato" ? "gato" : "perro";
    return (
      catalogProducts.find((p) => p.tags.some((t) => t.toLowerCase().includes(spTag))) ??
      catalogProducts[0]
    );
  }, [primaryPet]);

  const handleRepeatLatestOrder = () => {
    if (!latestOrder) return;
    let added = 0;
    for (const item of latestOrder.items) {
      const cat = catalogProducts.find((p) => p.id === item.productId);
      if (cat) {
        onAddToCart(cat, item.quantity);
        added += 1;
      }
    }
    if (added > 0) {
      navigateToPath("/carrito");
    }
  };

  return (
    <div className="acc-section-stack">
      {/* Latest Order */}
      <section className="acc-dash-block" aria-labelledby="dash-orders-title">
        <div className="acc-block-head">
          <h2 id="dash-orders-title">
            Mis últimos pedidos <Sparks className="is-inline" />
          </h2>
          {latestOrder && (
            <a href="/mi-cuenta/pedidos" className="acc-head-link" onClick={(e) => navigateTo(e, "/mi-cuenta/pedidos")}>
              Ver todos los pedidos →
            </a>
          )}
        </div>

        {!latestOrder ? (
          <div className="acc-empty-box">
            <strong>Aún no tienes pedidos en esta cuenta</strong>
            <p>
              Cuando completes una compra desde tu carrito con sesión iniciada, aparecerá aquí con
              el seguimiento completo.
            </p>
            <a
              href="/productos#catalogo"
              className="acc-primary-btn"
              onClick={(e) => navigateTo(e, "/productos#catalogo")}
            >
              <span>Explorar catálogo</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        ) : (
          <article className="acc-latest-order-card">
            <div className="acc-order-top">
              <div>
                <div className="acc-order-title-row">
                  <h3>Pedido #{latestOrder.orderNumber}</h3>
                  <span className="acc-demo-pill">Demo</span>
                </div>
                <p>Realizado el {formatShortDateEs(latestOrder.createdAtMs)}</p>
              </div>
              <div className="acc-order-top-right">
                <span className={`acc-status-badge is-${ORDER_STATUS_META[latestOrder.status].tone}`}>
                  {ORDER_STATUS_META[latestOrder.status].label}
                </span>
                <strong>{formatSoles(latestOrder.total)}</strong>
              </div>
            </div>

            <div className="acc-order-mini-items">
              {latestOrder.items.slice(0, 3).map((item) => (
                <div className="acc-order-mini-chip" key={item.productId}>
                  <img src={`${assetBase}/${item.image}`} alt={item.name} />
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                </div>
              ))}
            </div>

            <div className="acc-latest-order-actions">
              <a
                href="/mi-cuenta/pedidos"
                className="acc-mint-pill-btn"
                onClick={(e) => navigateTo(e, "/mi-cuenta/pedidos")}
              >
                Ver detalles →
              </a>
              <button type="button" className="acc-primary-btn is-sm" onClick={handleRepeatLatestOrder}>
                <span>↻ Volver a comprar</span>
              </button>
            </div>
          </article>
        )}
      </section>

      {/* Quick Actions */}
      <section className="acc-dash-block" aria-labelledby="dash-quick-title">
        <div className="acc-block-head">
          <h2 id="dash-quick-title">
            Accesos rápidos <Sparks className="is-inline" />
          </h2>
        </div>

        <div className="acc-quick-grid">
          <a
            href="/mi-cuenta/volver-a-comprar"
            className="acc-quick-card is-cream"
            onClick={(e) => navigateTo(e, "/mi-cuenta/volver-a-comprar")}
          >
            <span className="acc-quick-icon is-coral">
              <ReorderNavIcon />
            </span>
            <strong>Volver a comprar</strong>
            <span>Repite tus productos frecuentes en segundos.</span>
          </a>

          <a
            href="/ayuda?panel=orientacion"
            className="acc-quick-card is-mint"
            onClick={(e) => navigateTo(e, "/ayuda?panel=orientacion")}
          >
            <span className="acc-quick-icon is-green">
              <CheckMiniIcon />
            </span>
            <strong>Solicitar orientación</strong>
            <span>Resuelve dudas con respaldo veterinario.</span>
          </a>

          <a
            href="/ayuda?panel=whatsapp"
            className="acc-quick-card is-blue"
            onClick={(e) => navigateTo(e, "/ayuda?panel=whatsapp")}
          >
            <span className="acc-quick-icon is-blue">💬</span>
            <strong>Conectar por WhatsApp</strong>
            <span>Atención rápida sobre pedidos o productos.</span>
          </a>

          <a
            href="/aprende/blogs"
            className="acc-quick-card is-amber"
            onClick={(e) => navigateTo(e, "/aprende/blogs")}
          >
            <span className="acc-quick-icon is-amber">📖</span>
            <strong>Ver guías de cuidado</strong>
            <span>Consejos prácticos de higiene y salud.</span>
          </a>
        </div>
      </section>

      {/* Pets & Favorites Split */}
      <div className="acc-dash-split">
        <section className="acc-dash-block" aria-labelledby="dash-pets-title">
          <div className="acc-block-head">
            <h2 id="dash-pets-title">
              Mis mascotas <Sparks className="is-inline" />
            </h2>
            <a
              href="/mi-cuenta/mascotas"
              className="acc-head-link"
              onClick={(e) => navigateTo(e, "/mi-cuenta/mascotas")}
            >
              Ver todas →
            </a>
          </div>

          <div className="acc-dash-pets-row">
            {pets.slice(0, 2).map((pet) => (
              <a
                key={pet.id}
                href="/mi-cuenta/mascotas"
                className="acc-dash-pet-tile"
                onClick={(e) => navigateTo(e, "/mi-cuenta/mascotas")}
              >
                <img
                  src={
                    pet.photoDataUrl ||
                    (pet.species === "Gato"
                      ? `${assetBase}/76c0f.png`
                      : pet.species === "Otro"
                        ? `${assetBase}/4a9b4.png`
                        : `${assetBase}/fff8d.png`)
                  }
                  alt={pet.name}
                />
                <div>
                  <strong>{pet.name}</strong>
                  <span>
                    {pet.species} · {pet.age}
                  </span>
                </div>
              </a>
            ))}

            <a
              href="/mi-cuenta/mascotas"
              className="acc-dash-add-pet-tile"
              onClick={(e) => navigateTo(e, "/mi-cuenta/mascotas")}
            >
              <span aria-hidden="true">+</span>
              <strong>Agregar mascota</strong>
            </a>
          </div>
        </section>

        <section className="acc-dash-block" aria-labelledby="dash-favs-title">
          <div className="acc-block-head">
            <h2 id="dash-favs-title">
              Mis favoritos <Sparks className="is-inline" />
            </h2>
            <a
              href="/mi-cuenta/favoritos"
              className="acc-head-link"
              onClick={(e) => navigateTo(e, "/mi-cuenta/favoritos")}
            >
              Ver todos ({favoriteIds.length}) →
            </a>
          </div>

          {favProducts.length === 0 ? (
            <div className="acc-empty-box is-compact">
              <p>Aún no guardas productos favoritos.</p>
              <a
                href="/productos#catalogo"
                className="acc-mint-pill-btn"
                onClick={(e) => navigateTo(e, "/productos#catalogo")}
              >
                Explorar catálogo →
              </a>
            </div>
          ) : (
            <div className="acc-dash-favs-list">
              {favProducts.map((prod) => (
                <div className="acc-dash-fav-row" key={prod.id}>
                  <img src={`${assetBase}/${prod.image}`} alt={prod.name} />
                  <div className="acc-dash-fav-copy">
                    <a
                      href={`/productos/${prod.id}`}
                      onClick={(e) => navigateTo(e, `/productos/${prod.id}`)}
                    >
                      {prod.name}
                    </a>
                    <strong>{prod.price}</strong>
                  </div>
                  <button
                    type="button"
                    className="acc-cart-icon-btn"
                    onClick={() => onAddToCart(prod, 1)}
                  >
                    + Carrito
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Personalized Pet Recommendation */}
      <section className="acc-reco-banner" aria-label="Recomendación personalizada">
        <div className="acc-reco-left">
          <img src={`${assetBase}/${petRecommendedProduct.image}`} alt={petRecommendedProduct.name} />
          <div>
            <span className="acc-reco-pill">
              {primaryPet ? `Recomendado para ${primaryPet.name}` : "Recomendado para tu mascota"}
            </span>
            <h3>{petRecommendedProduct.name}</h3>
            <p>{petRecommendedProduct.description}</p>
          </div>
        </div>
        <div className="acc-reco-right">
          <strong>{petRecommendedProduct.price}</strong>
          <button
            type="button"
            className="acc-primary-btn"
            onClick={() => onAddToCart(petRecommendedProduct, 1)}
          >
            Agregar al carrito →
          </button>
        </div>
      </section>
    </div>
  );
}

/* ==================== 2. MIS PEDIDOS ==================== */

function PedidosSection({
  assetBase,
  orders,
  onAddToCart,
  navigateTo,
  navigateToPath,
}: {
  assetBase: string;
  orders: SavedOrder[];
  onAddToCart: (product: CatalogProduct, quantity?: number) => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  navigateToPath: (path: string) => void;
}) {
  const [filter, setFilter] = useState<"todos" | OrderStatus>("todos");
  const [detailOrder, setDetailOrder] = useState<SavedOrder | null>(null);

  const counts = {
    todos: orders.length,
    en_preparacion: orders.filter((o) => o.status === "en_preparacion").length,
    en_camino: orders.filter((o) => o.status === "en_camino").length,
    entregado: orders.filter((o) => o.status === "entregado").length,
    cancelado: orders.filter((o) => o.status === "cancelado").length,
  };

  const filteredOrders =
    filter === "todos" ? orders : orders.filter((o) => o.status === filter);

  const handleRepeatOrder = (order: SavedOrder) => {
    let added = 0;
    for (const item of order.items) {
      const found = catalogProducts.find((c) => c.id === item.productId);
      if (found) {
        onAddToCart(found, item.quantity);
        added += 1;
      }
    }
    if (added > 0) {
      navigateToPath("/carrito");
    }
  };

  const statusFilters: { id: "todos" | OrderStatus; label: string; count: number }[] = [
    { id: "todos", label: "Todos", count: counts.todos },
    { id: "en_preparacion", label: "En preparación", count: counts.en_preparacion },
    { id: "en_camino", label: "En camino", count: counts.en_camino },
    { id: "entregado", label: "Entregados", count: counts.entregado },
    { id: "cancelado", label: "Cancelados", count: counts.cancelado },
  ];

  return (
    <div className="acc-section-stack">
      <div className="acc-filter-pills" role="tablist" aria-label="Filtrar pedidos por estado">
        {statusFilters.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            className={`acc-filter-pill${filter === f.id ? " is-active" : ""}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label} ({f.count})
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="acc-empty-box">
          <strong>
            {orders.length === 0
              ? "Aún no tienes pedidos registrados"
              : "No hay pedidos en este estado"}
          </strong>
          <p>
            {orders.length === 0
              ? "Realiza una compra de demostración desde el carrito con sesión iniciada para guardarla en tu historial."
              : "Prueba con otra categoría del filtro superior."}
          </p>
          {orders.length === 0 && (
            <a
              href="/productos#catalogo"
              className="acc-primary-btn"
              onClick={(e) => navigateTo(e, "/productos#catalogo")}
            >
              <span>Explorar catálogo</span>
              <span aria-hidden="true">→</span>
            </a>
          )}
        </div>
      ) : (
        <div className="acc-orders-list">
          {filteredOrders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const firstItem = order.items[0];
            return (
              <article className="acc-order-card" key={order.id}>
                <div className="acc-order-top">
                  <div>
                    <div className="acc-order-title-row">
                      <h3>Pedido #{order.orderNumber}</h3>
                      <span className="acc-demo-pill">Demo</span>
                    </div>
                    <p>Realizado el {formatShortDateEs(order.createdAtMs)}</p>
                  </div>
                  <div className="acc-order-top-right">
                    <span className={`acc-status-badge is-${meta.tone}`}>{meta.label}</span>
                    <strong>{formatSoles(order.total)}</strong>
                  </div>
                </div>

                {/* Progress Steps */}
                {order.status !== "cancelado" && (
                  <div className="acc-order-tracker" aria-label="Estado del envío">
                    {["Confirmado", "En preparación", "En camino", "Entregado"].map((lbl, idx) => {
                      const done = idx <= meta.stepIndex;
                      return (
                        <div key={lbl} className={`acc-track-step${done ? " is-done" : ""}`}>
                          <span className="acc-track-dot">{done ? "✓" : ""}</span>
                          <span>{lbl}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="acc-order-body">
                  {firstItem && (
                    <div className="acc-order-item-preview">
                      <img src={`${assetBase}/${firstItem.image}`} alt={firstItem.name} />
                      <div>
                        <strong>{firstItem.name}</strong>
                        <span>
                          Cantidad: {firstItem.quantity}
                          {order.items.length > 1
                            ? ` (+${order.items.length - 1} producto${order.items.length > 2 ? "s" : ""} más)`
                            : ""}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="acc-order-card-actions">
                    <button
                      type="button"
                      className="acc-mint-pill-btn"
                      onClick={() => setDetailOrder(order)}
                    >
                      <span>Ver detalles</span>
                      <span aria-hidden="true">→</span>
                    </button>
                    <button
                      type="button"
                      className="acc-primary-btn is-sm"
                      onClick={() => handleRepeatOrder(order)}
                    >
                      <span>↻ Volver a comprar</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Order detail modal */}
      {detailOrder && (
        <div
          className="acc-modal-backdrop"
          role="presentation"
          onClick={() => setDetailOrder(null)}
        >
          <section
            className="acc-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="acc-modal-close"
              aria-label="Cerrar detalle del pedido"
              onClick={() => setDetailOrder(null)}
            >
              ×
            </button>
            <div className="acc-order-title-row">
              <h3 id="order-modal-title">Pedido #{detailOrder.orderNumber}</h3>
              <span className="acc-demo-pill">Demo</span>
              <span className={`acc-status-badge is-${ORDER_STATUS_META[detailOrder.status].tone}`}>
                {ORDER_STATUS_META[detailOrder.status].label}
              </span>
            </div>
            <p className="acc-modal-sub">
              Realizado el {formatShortDateEs(detailOrder.createdAtMs)} · {detailOrder.receiptLabel}{" "}
              · {detailOrder.paymentMethodLabel}
            </p>

            <div className="acc-modal-address-box">
              <strong>Entrega</strong>
              <p>
                {detailOrder.delivery.nombre} {detailOrder.delivery.apellidos} ·{" "}
                {formatDeliveryAddress(detailOrder.delivery)}
              </p>
              <span>
                {detailOrder.shippingLabel} ({detailOrder.shippingEta})
              </span>
            </div>

            <div className="acc-modal-items">
              {detailOrder.items.map((item) => (
                <div className="acc-modal-item-row" key={item.productId}>
                  <img src={`${assetBase}/${item.image}`} alt={item.name} />
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      {item.quantity} × {formatSoles(item.unitPrice)}
                    </span>
                  </div>
                  <strong>{formatSoles(item.lineSubtotal)}</strong>
                </div>
              ))}
            </div>

            <div className="acc-modal-totals">
              <div>
                <span>Subtotal</span>
                <span>{formatSoles(detailOrder.subtotal)}</span>
              </div>
              <div>
                <span>{detailOrder.shippingLabel}</span>
                <span>{formatSoles(detailOrder.shippingCost)}</span>
              </div>
              <div className="is-total">
                <strong>Total pagado (demo)</strong>
                <strong>{formatSoles(detailOrder.total)}</strong>
              </div>
            </div>

            <div className="acc-form-actions">
              <button
                type="button"
                className="acc-outline-btn"
                onClick={() => setDetailOrder(null)}
              >
                Cerrar
              </button>
              <button
                type="button"
                className="acc-primary-btn"
                onClick={() => {
                  const target = detailOrder;
                  setDetailOrder(null);
                  handleRepeatOrder(target);
                }}
              >
                ↻ Volver a comprar todo →
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/* ==================== 3. VOLVER A COMPRAR ==================== */

type FrequentItem = {
  productId: string;
  name: string;
  image: string;
  lastPurchasedMs: number;
  purchaseCount: number;
  catalogProduct: CatalogProduct | null;
  available: boolean;
  unitPrice: number;
};

function VolverAComprarSection({
  assetBase,
  orders,
  favoriteIds,
  onAddToCart,
  onToggleFavorite,
  navigateTo,
}: {
  assetBase: string;
  orders: SavedOrder[];
  favoriteIds: string[];
  onAddToCart: (product: CatalogProduct, quantity?: number) => void;
  onToggleFavorite: (product: CatalogProduct) => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  const [sortBy, setSortBy] = useState<"recent" | "frequent" | "price">("recent");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [addedMsg, setAddedMsg] = useState("");

  const frequentItems = useMemo(() => {
    const map = new Map<string, FrequentItem>();
    for (const order of orders) {
      for (const item of order.items) {
        const liveCatalog = catalogProducts.find((c) => c.id === item.productId) ?? null;
        const available = Boolean(liveCatalog);
        const unitPrice = liveCatalog ? parsePriceSoles(liveCatalog.price) : item.unitPrice;
        const existing = map.get(item.productId);
        if (!existing) {
          map.set(item.productId, {
            productId: item.productId,
            name: liveCatalog?.name ?? item.name,
            image: liveCatalog?.image ?? item.image,
            lastPurchasedMs: order.createdAtMs,
            purchaseCount: item.quantity,
            catalogProduct: liveCatalog,
            available,
            unitPrice,
          });
        } else {
          existing.purchaseCount += item.quantity;
          if (order.createdAtMs > existing.lastPurchasedMs) {
            existing.lastPurchasedMs = order.createdAtMs;
          }
        }
      }
    }

    const arr = Array.from(map.values());
    if (sortBy === "frequent") {
      arr.sort((a, b) => b.purchaseCount - a.purchaseCount);
    } else if (sortBy === "price") {
      arr.sort((a, b) => a.unitPrice - b.unitPrice);
    } else {
      arr.sort((a, b) => b.lastPurchasedMs - a.lastPurchasedMs);
    }
    return arr;
  }, [orders, sortBy]);

  const availableItems = frequentItems.filter((it) => it.available);
  const selectedAvailable = availableItems.filter((it) => selectedIds[it.productId]);
  const allSelected =
    availableItems.length > 0 && selectedAvailable.length === availableItems.length;

  const getQty = (id: string) => Math.max(1, quantities[id] ?? 1);

  const setQty = (id: string, delta: number) => {
    setQuantities((cur) => ({
      ...cur,
      [id]: Math.max(1, (cur[id] ?? 1) + delta),
    }));
  };

  const handleToggleAll = () => {
    if (allSelected) {
      setSelectedIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const item of availableItems) next[item.productId] = true;
      setSelectedIds(next);
    }
  };

  const handleAddOne = (item: FrequentItem) => {
    if (!item.catalogProduct) return;
    const qty = getQty(item.productId);
    onAddToCart(item.catalogProduct, qty);
    setAddedMsg(`Agregamos ${qty} × ${item.name} a tu carrito.`);
  };

  const handleAddSelected = () => {
    if (selectedAvailable.length === 0) return;
    let totalUnits = 0;
    for (const item of selectedAvailable) {
      if (item.catalogProduct) {
        const qty = getQty(item.productId);
        onAddToCart(item.catalogProduct, qty);
        totalUnits += qty;
      }
    }
    setAddedMsg(`Agregamos ${totalUnits} unidades de tu lista al carrito.`);
    setSelectedIds({});
  };

  const suggestedProducts = catalogProducts
    .filter((p) => !frequentItems.some((f) => f.productId === p.id))
    .slice(0, 4);

  return (
    <div className="acc-section-stack">
      <div className="acc-block-head">
        <h2>
          Tus compras frecuentes <Sparks className="is-inline" />
        </h2>
        <label className="acc-sort-label">
          <span>Ordenar por:</span>
          <PillSelect
            ariaLabel="Ordenar compras frecuentes"
            className="acc-sort-select"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: "recent", label: "Más recientes" },
              { value: "frequent", label: "Más comprados" },
              { value: "price", label: "Menor precio" },
            ]}
          />
        </label>
      </div>

      {addedMsg && (
        <p className="prf-info-alert" role="status">
          {addedMsg}
        </p>
      )}

      {frequentItems.length === 0 ? (
        <div className="acc-empty-box">
          <strong>Aún no tienes compras frecuentes</strong>
          <p>
            Aquí aparecerán automáticamente los productos de tus pedidos completados para volver a
            pedirlos con un clic.
          </p>
          <a
            href="/productos#catalogo"
            className="acc-primary-btn"
            onClick={(e) => navigateTo(e, "/productos#catalogo")}
          >
            <span>Explorar productos</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      ) : (
        <>
          <div className="acc-reorder-list">
            {frequentItems.map((item) => {
              const qty = getQty(item.productId);
              const checked = Boolean(selectedIds[item.productId]);
              return (
                <article
                  key={item.productId}
                  className={`acc-reorder-row${!item.available ? " is-unavailable" : ""}`}
                >
                  <label className="acc-reorder-check">
                    <input
                      type="checkbox"
                      disabled={!item.available}
                      checked={checked}
                      aria-label={`Seleccionar ${item.name}`}
                      onChange={(e) =>
                        setSelectedIds((cur) => ({ ...cur, [item.productId]: e.target.checked }))
                      }
                    />
                  </label>

                  <img src={`${assetBase}/${item.image}`} alt={item.name} className="acc-reorder-thumb" />

                  <div className="acc-reorder-info">
                    <strong>{item.name}</strong>
                    <span className="acc-reorder-price">
                      {formatSoles(item.unitPrice)} · {item.purchaseCount} u. compradas
                    </span>
                    {!item.available && (
                      <span className="acc-unavailable-badge">No disponible actualmente</span>
                    )}
                  </div>

                  <div className="acc-reorder-date">
                    <span>📅 Última compra:</span>
                    <strong>{formatShortDateEs(item.lastPurchasedMs)}</strong>
                  </div>

                  <div className="chk-qty-box">
                    <button
                      type="button"
                      disabled={!item.available || qty <= 1}
                      aria-label={`Disminuir cantidad de ${item.name}`}
                      onClick={() => setQty(item.productId, -1)}
                    >
                      −
                    </button>
                    <span>{qty}</span>
                    <button
                      type="button"
                      disabled={!item.available}
                      aria-label={`Aumentar cantidad de ${item.name}`}
                      onClick={() => setQty(item.productId, 1)}
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className="acc-primary-btn is-sm"
                    disabled={!item.available}
                    onClick={() => handleAddOne(item)}
                  >
                    <span>🛒 Agregar</span>
                  </button>
                </article>
              );
            })}
          </div>

          <div className="acc-reorder-bulk-bar">
            <label className="acc-checkbox-row">
              <input
                type="checkbox"
                checked={allSelected}
                disabled={availableItems.length === 0}
                onChange={handleToggleAll}
              />
              <span>Seleccionar todos ({availableItems.length})</span>
            </label>

            <button
              type="button"
              className="acc-mint-pill-btn"
              disabled={selectedAvailable.length === 0}
              onClick={handleAddSelected}
            >
              🛒 Agregar seleccionados al carrito ({selectedAvailable.length})
            </button>
          </div>
        </>
      )}

      {/* También te puede interesar */}
      <section className="acc-sub-block" aria-labelledby="acc-also-title">
        <div className="acc-block-head">
          <h2 id="acc-also-title">
            También te puede interesar <Sparks className="is-inline" />
          </h2>
        </div>

        <div className="acc-also-grid">
          {suggestedProducts.map((prod) => {
            const isFav = favoriteIds.includes(prod.id);
            return (
              <article className="acc-also-card" key={prod.id}>
                <button
                  type="button"
                  className={`acc-also-fav${isFav ? " is-active" : ""}`}
                  aria-label={isFav ? `Quitar ${prod.name} de favoritos` : `Guardar ${prod.name}`}
                  onClick={() => onToggleFavorite(prod)}
                >
                  <HeartNavIcon filled={isFav} />
                </button>
                <a
                  href={`/productos/${prod.id}`}
                  className="acc-also-img"
                  onClick={(e) => navigateTo(e, `/productos/${prod.id}`)}
                >
                  <img src={`${assetBase}/${prod.image}`} alt={prod.name} />
                </a>
                <a
                  href={`/productos/${prod.id}`}
                  className="acc-also-name"
                  onClick={(e) => navigateTo(e, `/productos/${prod.id}`)}
                >
                  {prod.name}
                </a>
                <div className="acc-also-bottom">
                  <strong>{prod.price}</strong>
                  <button
                    type="button"
                    className="acc-circle-cart-btn"
                    aria-label={`Agregar ${prod.name} al carrito`}
                    onClick={() => {
                      onAddToCart(prod, 1);
                      setAddedMsg(`Agregamos ${prod.name} a tu carrito.`);
                    }}
                  >
                    🛒
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* ==================== 5. FAVORITOS ==================== */

function FavoritosSection({
  assetBase,
  favoriteIds,
  onAddToCart,
  onToggleFavorite,
  navigateTo,
}: {
  assetBase: string;
  favoriteIds: string[];
  onAddToCart: (product: CatalogProduct, quantity?: number) => void;
  onToggleFavorite: (product: CatalogProduct) => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  const [speciesFilter, setSpeciesFilter] = useState<"todos" | "perros" | "gatos">("todos");
  const [sortBy, setSortBy] = useState<"recent" | "price-asc" | "price-desc" | "name">("recent");
  const [addedId, setAddedId] = useState<string | null>(null);

  const favoriteProducts = useMemo(() => {
    const ordered: CatalogProduct[] = [];
    for (const id of favoriteIds) {
      const found = catalogProducts.find((p) => p.id === id);
      if (found) ordered.push(found);
    }
    return ordered;
  }, [favoriteIds]);

  const dogProducts = favoriteProducts.filter((p) =>
    p.tags.some((t) => t.toLowerCase().includes("perro")),
  );
  const catProducts = favoriteProducts.filter((p) =>
    p.tags.some((t) => t.toLowerCase().includes("gato")),
  );

  const visibleProducts = useMemo(() => {
    const base =
      speciesFilter === "perros"
        ? dogProducts
        : speciesFilter === "gatos"
          ? catProducts
          : favoriteProducts;
    const copy = [...base];
    if (sortBy === "price-asc") {
      copy.sort((a, b) => parsePriceSoles(a.price) - parsePriceSoles(b.price));
    } else if (sortBy === "price-desc") {
      copy.sort((a, b) => parsePriceSoles(b.price) - parsePriceSoles(a.price));
    } else if (sortBy === "name") {
      copy.sort((a, b) => a.name.localeCompare(b.name, "es"));
    }
    return copy;
  }, [speciesFilter, sortBy, favoriteProducts, dogProducts, catProducts]);

  return (
    <div className="acc-section-stack">
      <div className="acc-fav-toolbar">
        <div className="acc-filter-pills" role="tablist" aria-label="Filtrar favoritos por mascota">
          <button
            type="button"
            role="tab"
            aria-selected={speciesFilter === "todos"}
            className={`acc-filter-pill${speciesFilter === "todos" ? " is-active" : ""}`}
            onClick={() => setSpeciesFilter("todos")}
          >
            Todos ({favoriteProducts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={speciesFilter === "perros"}
            className={`acc-filter-pill${speciesFilter === "perros" ? " is-active" : ""}`}
            onClick={() => setSpeciesFilter("perros")}
          >
            🐶 Perros ({dogProducts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={speciesFilter === "gatos"}
            className={`acc-filter-pill${speciesFilter === "gatos" ? " is-active" : ""}`}
            onClick={() => setSpeciesFilter("gatos")}
          >
            🐱 Gatos ({catProducts.length})
          </button>
        </div>

        <label className="acc-sort-label">
          <span>Ordenar por:</span>
          <PillSelect
            ariaLabel="Ordenar favoritos"
            className="acc-sort-select"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: "recent", label: "Más recientes" },
              { value: "price-asc", label: "Menor precio" },
              { value: "price-desc", label: "Mayor precio" },
              { value: "name", label: "Nombre A–Z" },
            ]}
          />
        </label>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="acc-empty-box">
          <strong>
            {favoriteProducts.length === 0
              ? "Todavía no tienes favoritos guardados"
              : "No tienes favoritos en esta categoría"}
          </strong>
          <p>
            Toca el corazón en cualquier producto del catálogo o su ficha para guardarlo aquí y
            sincronizarlo con tu cuenta.
          </p>
          <a
            href="/productos#catalogo"
            className="acc-primary-btn"
            onClick={(e) => navigateTo(e, "/productos#catalogo")}
          >
            <span>Explorar productos</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      ) : (
        <div className="acc-fav-grid">
          {visibleProducts.map((product) => (
            <article className="acc-fav-card" key={product.id}>
              <button
                type="button"
                className="acc-fav-heart"
                aria-label={`Quitar ${product.name} de favoritos`}
                onClick={() => onToggleFavorite(product)}
              >
                <HeartNavIcon filled />
              </button>

              <a
                href={`/productos/${product.id}`}
                className="acc-fav-img-wrap"
                onClick={(e) => navigateTo(e, `/productos/${product.id}`)}
              >
                <img src={`${assetBase}/${product.image}`} alt={product.name} />
              </a>

              <div className="acc-fav-body">
                <a
                  href={`/productos/${product.id}`}
                  className="acc-fav-title"
                  onClick={(e) => navigateTo(e, `/productos/${product.id}`)}
                >
                  {product.name}
                </a>
                <span className="acc-fav-tags">{product.tags.join(" · ")}</span>
                <strong className="acc-fav-price">{product.price}</strong>
                <span className="acc-avail-pill">✓ Disponible</span>
              </div>

              <div className="acc-fav-card-actions">
                <button
                  type="button"
                  className="acc-primary-btn is-sm is-grow"
                  onClick={() => {
                    onAddToCart(product, 1);
                    setAddedId(product.id);
                    window.setTimeout(() => {
                      setAddedId((cur) => (cur === product.id ? null : cur));
                    }, 1200);
                  }}
                >
                  <span>{addedId === product.id ? "Agregado ✓" : "🛒 Agregar al carrito"}</span>
                </button>
                <button
                  type="button"
                  className="acc-circle-icon-btn is-danger"
                  aria-label={`Eliminar ${product.name} de favoritos`}
                  onClick={() => onToggleFavorite(product)}
                >
                  <TrashActionIcon />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ==================== MAIN ACCOUNT SHELL & SIDEBAR ==================== */

export default function MiCuentaPage({
  section,
  assetBase,
  cartCount,
  favoriteIds,
  onCartOpen,
  onFavoritesOpen,
  onAddToCart,
  onToggleFavorite,
  navigateTo,
  navigateToPath,
  HeaderComponent,
  FooterComponent,
}: MiCuentaPageProps) {
  const {
    user,
    account,
    pets,
    addresses,
    paymentMethods,
    orders,
    firstName,
    displayName,
    logout,
  } = useAccount();

  const [loggingOut, setLoggingOut] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [stagedAvatar, setStagedAvatar] = useState<string | null>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState("");

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, [section]);

  useEffect(() => {
    if (!photoModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !avatarSaving) {
        setPhotoModalOpen(false);
        setStagedAvatar(null);
        setAvatarError("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [photoModalOpen, avatarSaving]);

  if (!user) return null;

  const savedAvatar = account?.avatarDataUrl || "";
  const previewAvatar = stagedAvatar !== null ? stagedAvatar : savedAvatar;
  const hasStagedChange = stagedAvatar !== null && stagedAvatar !== savedAvatar;

  const openPhotoModal = () => {
    setStagedAvatar(null);
    setAvatarError("");
    setPhotoModalOpen(true);
  };

  const closePhotoModal = () => {
    if (avatarSaving) return;
    setPhotoModalOpen(false);
    setStagedAvatar(null);
    setAvatarError("");
  };

  const handleAvatarFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setAvatarError("");
    setAvatarLoading(true);
    try {
      const dataUrl = await compressAvatarPhotoToDataUrl(file);
      setStagedAvatar(dataUrl);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "No pudimos cargar esa imagen.");
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleSaveAvatar = async () => {
    if (stagedAvatar === null || avatarSaving) return;
    setAvatarError("");
    setAvatarSaving(true);
    try {
      await updateUserAvatar(user.uid, stagedAvatar);
      setPhotoModalOpen(false);
      setStagedAvatar(null);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "No pudimos guardar la foto de perfil.");
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (avatarSaving) return;
    setAvatarError("");
    if (!savedAvatar) {
      setStagedAvatar(null);
      return;
    }
    setAvatarSaving(true);
    try {
      await updateUserAvatar(user.uid, "");
      setStagedAvatar(null);
      setPhotoModalOpen(false);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "No pudimos quitar la foto de perfil.");
    } finally {
      setAvatarSaving(false);
    }
  };

  const renderProfileAvatarHeader = (variant: "sidebar" | "mobile") => (
    <div className={variant === "sidebar" ? "acc-sidebar-head" : "acc-mobile-profile-card"}>
      <div className="acc-avatar-wrap">
        <button
          type="button"
          className="acc-avatar-circle-btn"
          onClick={openPhotoModal}
          aria-label="Cambiar foto de perfil"
          title="Cambiar foto de perfil"
        >
          {savedAvatar ? (
            <img
              src={savedAvatar}
              alt={`Foto de perfil de ${displayName}`}
              className="acc-avatar-img"
            />
          ) : (
            <span className="acc-avatar-default-ico" aria-hidden="true">
              <ProfileUserIcon />
            </span>
          )}
        </button>
        <button
          type="button"
          className="acc-avatar-cam-btn"
          onClick={openPhotoModal}
          aria-label="Cambiar foto de perfil"
          title="Cambiar foto de perfil"
        >
          <CameraBadgeIcon />
        </button>
      </div>

      <div className="acc-sidebar-user-meta">
        <strong>Mi cuenta</strong>
        <span className="acc-sidebar-user-name">{displayName}</span>
        {variant === "mobile" && (
          <button type="button" className="acc-avatar-inline-action" onClick={openPhotoModal}>
            Cambiar foto de perfil
          </button>
        )}
      </div>
    </div>
  );

  const meta = SECTION_META[section];

  const navItems: { id: CuentaSection; label: string; path: string; icon: ReactNode }[] = [
    { id: "dashboard", label: "Mi cuenta", path: "/mi-cuenta", icon: <HomeNavIcon /> },
    { id: "pedidos", label: "Mis pedidos", path: "/mi-cuenta/pedidos", icon: <OrdersNavIcon /> },
    { id: "mascotas", label: "Mis mascotas", path: "/mi-cuenta/mascotas", icon: <PetsNavIcon /> },
    { id: "favoritos", label: "Favoritos", path: "/mi-cuenta/favoritos", icon: <HeartNavIcon /> },
    { id: "direcciones", label: "Direcciones", path: "/mi-cuenta/direcciones", icon: <PinNavIcon /> },
    {
      id: "metodos-de-pago",
      label: "Métodos de pago",
      path: "/mi-cuenta/metodos-de-pago",
      icon: <CardNavIcon />,
    },
    {
      id: "volver-a-comprar",
      label: "Volver a comprar",
      path: "/mi-cuenta/volver-a-comprar",
      icon: <ReorderNavIcon />,
    },
    {
      id: "notificaciones",
      label: "Notificaciones",
      path: "/mi-cuenta/notificaciones",
      icon: <BellNavIcon />,
    },
    {
      id: "configuracion",
      label: "Configuración",
      path: "/mi-cuenta/configuracion",
      icon: <GearIcon />,
    },
  ];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigateToPath("/mi-perfil");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="page acc-page">
      <HeaderComponent
        cartCount={cartCount}
        favoriteCount={favoriteIds.length}
        onCartOpen={onCartOpen}
        onFavoritesOpen={onFavoritesOpen}
      />

      <div className="blogs-breadcrumb-bar">
        <nav className="blogs-breadcrumb" aria-label="Ruta de navegación">
          <a href="/" onClick={(e) => navigateTo(e, "/")}>
            <span>Inicio</span>
          </a>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          {section === "dashboard" ? (
            <span className="blogs-breadcrumb-current" aria-current="page">
              Mi cuenta
            </span>
          ) : (
            <>
              <a href="/mi-cuenta" onClick={(e) => navigateTo(e, "/mi-cuenta")}>
                Mi cuenta
              </a>
              <span className="blogs-breadcrumb-sep" aria-hidden="true">
                /
              </span>
              <span className="blogs-breadcrumb-current" aria-current="page">
                {meta.breadcrumb}
              </span>
            </>
          )}
        </nav>
      </div>

      <div className="acc-shell">
        {/* Desktop Sticky Sidebar */}
        <aside className="acc-sidebar" aria-label="Menú de Mi cuenta">
          {renderProfileAvatarHeader("sidebar")}

          <nav className="acc-sidebar-nav">
            {navItems.map((item) => {
              const isActive = section === item.id;
              return (
                <a
                  key={item.id}
                  href={item.path}
                  className={`acc-nav-link${isActive ? " is-active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => navigateTo(e, item.path)}
                >
                  <span className="acc-nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="acc-sidebar-footer">
            <button
              type="button"
              className="acc-logout-btn"
              disabled={loggingOut}
              onClick={handleLogout}
            >
              <span className="acc-nav-icon">
                <LogoutNavIcon />
              </span>
              <span>{loggingOut ? "Cerrando..." : "Cerrar sesión"}</span>
            </button>
          </div>
        </aside>

        {/* Main Account Area */}
        <div className="acc-workspace">
          {/* Mobile Profile Header (Avatar + Name) */}
          {renderProfileAvatarHeader("mobile")}

          {/* Mobile Horizontal Nav */}
          <nav className="acc-mobile-nav" aria-label="Secciones de Mi cuenta en celular">
            {navItems.map((item) => {
              const isActive = section === item.id;
              return (
                <a
                  key={item.id}
                  href={item.path}
                  className={`acc-mobile-tab${isActive ? " is-active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => navigateTo(e, item.path)}
                >
                  {item.label}
                </a>
              );
            })}
            <button
              type="button"
              className="acc-mobile-tab is-logout"
              disabled={loggingOut}
              onClick={handleLogout}
            >
              Cerrar sesión
            </button>
          </nav>

          {/* Hero Header matching the mockups */}
          <section className="acc-hero" aria-labelledby="acc-hero-heading">
            <svg
              className="acc-hero-waves"
              viewBox="0 0 1100 300"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M160 296C460 250 790 148 1100 22V304H0V298C55 299 108 298 160 296Z" fill="#FFD05A" />
              <path d="M340 299C610 264 870 186 1100 102V304H0Z" fill="#FD791E" />
              <path d="M520 300C740 274 930 220 1100 162V304H0Z" fill="#015D4A" />
            </svg>

            <div className="acc-hero-copy">
              {section === "dashboard" ? (
                <>
                  <h1 id="acc-hero-heading">¡Hola, {firstName}! 👋</h1>
                  <p>{meta.subtitle}</p>
                </>
              ) : (
                <>
                  <span className="acc-hero-pill">Mi cuenta</span>
                  <h1 id="acc-hero-heading">
                    {meta.title} <Sparks className="is-inline" />
                  </h1>
                  <p>{meta.subtitle}</p>
                </>
              )}
            </div>

            <div className="acc-hero-pets" aria-hidden="true">
              <img src={`${assetBase}/ayuda/hero_pets.png`} alt="" />
            </div>

            <svg
              className="acc-hero-fg-wave"
              viewBox="0 0 1100 300"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M-2 294C410 298 790 278 1104 222V306H-2Z"
                fill="#FCF5EA"
              />
            </svg>
          </section>

          {/* Active Section Content */}
          <main className="acc-content">
            {section === "dashboard" && (
              <DashboardSection
                assetBase={assetBase}
                favoriteIds={favoriteIds}
                onAddToCart={onAddToCart}
                navigateTo={navigateTo}
                navigateToPath={navigateToPath}
              />
            )}

            {section === "pedidos" && (
              <PedidosSection
                assetBase={assetBase}
                orders={orders}
                onAddToCart={onAddToCart}
                navigateTo={navigateTo}
                navigateToPath={navigateToPath}
              />
            )}

            {section === "mascotas" && (
              <MascotasSection
                uid={user.uid}
                assetBase={assetBase}
                pets={pets}
                orders={orders}
                onAddToCart={(p) => onAddToCart(p, 1)}
                navigateTo={navigateTo}
              />
            )}

            {section === "favoritos" && (
              <FavoritosSection
                assetBase={assetBase}
                favoriteIds={favoriteIds}
                onAddToCart={onAddToCart}
                onToggleFavorite={onToggleFavorite}
                navigateTo={navigateTo}
              />
            )}

            {section === "direcciones" && (
              <DireccionesSection
                uid={user.uid}
                addresses={addresses}
                accountName={displayName}
                accountEmail={user.email || account?.email || ""}
                accountPhone={account?.phone || ""}
              />
            )}

            {section === "metodos-de-pago" && (
              <MetodosPagoSection uid={user.uid} paymentMethods={paymentMethods} />
            )}

            {section === "volver-a-comprar" && (
              <VolverAComprarSection
                assetBase={assetBase}
                orders={orders}
                favoriteIds={favoriteIds}
                onAddToCart={onAddToCart}
                onToggleFavorite={onToggleFavorite}
                navigateTo={navigateTo}
              />
            )}

            {(section === "notificaciones" || section === "configuracion") && (
              <NotificacionesConfigSection
                user={user}
                account={account}
                pets={pets}
                addresses={addresses}
                paymentMethods={paymentMethods}
                orders={orders}
                activeFocus={section}
                navigateTo={navigateTo}
                navigateToPath={navigateToPath}
              />
            )}
          </main>
        </div>
      </div>

      <FooterComponent showNewsletter />

      {photoModalOpen && (
        <div className="acc-modal-backdrop" role="presentation" onClick={closePhotoModal}>
          <section
            className="acc-modal-card acc-avatar-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="acc-avatar-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="acc-modal-close"
              aria-label="Cerrar selector de foto de perfil"
              disabled={avatarSaving}
              onClick={closePhotoModal}
            >
              ×
            </button>

            <h3 id="acc-avatar-modal-title">Foto de perfil</h3>
            <p className="acc-modal-sub">
              {hasStagedChange
                ? "Revisa la vista previa antes de guardar tu nueva foto."
                : "Elige una imagen desde tu dispositivo para personalizar tu cuenta."}
            </p>

            <div className="acc-avatar-preview-stage">
              <div className="acc-avatar-preview-circle">
                {previewAvatar ? (
                  <img
                    src={previewAvatar}
                    alt={`Vista previa de foto de perfil de ${displayName}`}
                    className="acc-avatar-img"
                  />
                ) : (
                  <span className="acc-avatar-default-ico is-large" aria-hidden="true">
                    <ProfileUserIcon />
                  </span>
                )}
              </div>
              <span className="acc-avatar-preview-caption">{displayName}</span>
            </div>

            {avatarError && (
              <p className="prf-error acc-avatar-modal-err" role="alert">
                {avatarError}
              </p>
            )}

            <input
              id="acc-avatar-file-input"
              type="file"
              accept="image/*"
              className="acc-sr-only"
              onChange={handleAvatarFileChange}
            />

            <div className="acc-avatar-modal-actions">
              <label
                htmlFor="acc-avatar-file-input"
                className={`acc-mint-pill-btn acc-avatar-pick-label${avatarLoading || avatarSaving ? " is-disabled" : ""}`}
              >
                <span className="acc-avatar-pick-ico" aria-hidden="true">
                  <CameraBadgeIcon />
                </span>
                <span>
                  {avatarLoading
                    ? "Cargando imagen..."
                    : previewAvatar
                      ? "Cambiar foto de perfil"
                      : "Cambiar foto de perfil"}
                </span>
              </label>

              {(savedAvatar || previewAvatar) && (
                <button
                  type="button"
                  className="acc-outline-btn is-danger-soft"
                  disabled={avatarLoading || avatarSaving}
                  onClick={handleRemoveAvatar}
                >
                  Quitar foto
                </button>
              )}
            </div>

            <div className="acc-form-actions acc-avatar-modal-footer">
              <button
                type="button"
                className="acc-outline-btn"
                disabled={avatarSaving}
                onClick={closePhotoModal}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="acc-primary-btn"
                disabled={!hasStagedChange || avatarLoading || avatarSaving}
                onClick={handleSaveAvatar}
              >
                <span>{avatarSaving ? "Guardando..." : "Guardar foto"}</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
