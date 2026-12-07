import { useEffect, useState } from "react";
import type { ComponentType, MouseEvent } from "react";
import type { CatalogProduct } from "./productSheetsData";
import { productSheetsById } from "./productSheetsData";

type ProductDetailPageProps = {
  product: CatalogProduct;
  assetBase: string;
  cartCount: number;
  favoriteCount?: number;
  isFavorite?: boolean;
  onCartOpen: () => void;
  onFavoritesOpen?: () => void;
  onAddToCart: (product: CatalogProduct, quantity?: number) => void;
  onToggleFavorite?: (product: CatalogProduct) => void;
  onOpen3D?: (product: CatalogProduct) => void;
  onOpenTutorial?: (product: CatalogProduct) => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  HeaderComponent: ComponentType<{
    cartCount?: number;
    favoriteCount?: number;
    onCartOpen?: () => void;
    onFavoritesOpen?: () => void;
  }>;
  FooterComponent: ComponentType<{ showNewsletter?: boolean }>;
};

function ProductSparks({ side = "right" }: { side?: "left" | "right" }) {
  return (
    <svg
      className={`pdp-sparks is-${side}`}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="8"
        y="4"
        width="6"
        height="16"
        rx="3"
        transform="rotate(-16 8 4)"
        fill="#F6B318"
      />
      <rect
        x="21"
        y="11"
        width="6"
        height="17"
        rx="3"
        transform="rotate(24 21 11)"
        fill="#F6B318"
      />
      <rect
        x="25"
        y="27"
        width="5"
        height="13"
        rx="2.5"
        transform="rotate(64 25 27)"
        fill="#F6B318"
      />
    </svg>
  );
}

function PawMiniIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="7" cy="8.5" r="2.1" />
      <circle cx="12" cy="6.8" r="2.2" />
      <circle cx="17" cy="8.5" r="2.1" />
      <path d="M12 11.2c-3.3 0-5.8 2.4-5.8 5.2 0 1.9 1.4 3.1 3.1 3.1 1 0 1.8-.4 2.7-.4.9 0 1.7.4 2.7.4 1.7 0 3.1-1.2 3.1-3.1 0-2.8-2.5-5.2-5.8-5.2Z" />
    </svg>
  );
}

function CubeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M12 2.8 4.2 7.2v9.6L12 21.2l7.8-4.4V7.2L12 2.8Z" strokeLinejoin="round" />
      <path d="M4.2 7.2 12 11.6l7.8-4.4M12 11.6v9.6" strokeLinejoin="round" />
    </svg>
  );
}

function StarRow() {
  return (
    <span className="pdp-stars" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <svg key={index} viewBox="0 0 20 20" fill="#F8A81B">
          <path d="M10 1.7 12.5 6.8l5.6.8-4 3.9.9 5.5-5-2.6-5 2.6.9-5.5-4-3.9 5.6-.8L10 1.7Z" />
        </svg>
      ))}
    </span>
  );
}

function CheckMiniIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M3.2 8.4 6.5 11.6 12.8 4.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M3 6h11v10H3z" strokeLinejoin="round" />
      <path d="M14 9h4.2l2.8 3.2V16h-7V9Z" strokeLinejoin="round" />
      <circle cx="7.2" cy="17.5" r="2" />
      <circle cx="17.5" cy="17.5" r="2" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="4" y="8.5" width="12" height="8.5" rx="2.2" />
      <path d="M6.8 8.5V6.4a3.2 3.2 0 0 1 6.4 0v2.1" strokeLinecap="round" />
    </svg>
  );
}

export default function ProductDetailPage({
  product,
  assetBase,
  cartCount,
  favoriteCount = 0,
  isFavorite = false,
  onCartOpen,
  onFavoritesOpen,
  onAddToCart,
  onToggleFavorite,
  onOpen3D,
  onOpenTutorial,
  navigateTo,
  HeaderComponent,
  FooterComponent,
}: ProductDetailPageProps) {
  const sheet = productSheetsById[product.id];
  const [quantity, setQuantity] = useState(1);
  const [addedQty, setAddedQty] = useState<number | null>(null);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    descripcion: true,
    "modo-de-uso": false,
    precauciones: false,
  });

  useEffect(() => {
    setQuantity(1);
    setAddedQty(null);
    setOpenAccordions({
      descripcion: true,
      "modo-de-uso": false,
      precauciones: false,
    });
  }, [product.id]);

  if (!sheet) return null;

  const toggleAccordion = (id: string) => {
    setOpenAccordions((current) => ({ ...current, [id]: !current[id] }));
  };

  const handleAdd = () => {
    onAddToCart(product, quantity);
    setAddedQty(quantity);
  };

  return (
    <div className="page pdp-page">
      <HeaderComponent
        cartCount={cartCount}
        favoriteCount={favoriteCount}
        onCartOpen={onCartOpen}
        onFavoritesOpen={onFavoritesOpen}
      />

      <main className="pdp-main">
        <div className="pdp-container">
          <nav className="pdp-breadcrumb" aria-label="Ruta de navegación">
            <a href="/" onClick={(event) => navigateTo(event, "/")}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path
                  d="M3.5 9.2 10 3.7l6.5 5.5v6.8a1 1 0 0 1-1 1h-3.6v-4.5H8.1V17H4.5a1 1 0 0 1-1-1V9.2Z"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Inicio</span>
            </a>
            <span aria-hidden="true">/</span>
            <a href="/productos#catalogo" onClick={(event) => navigateTo(event, "/productos#catalogo")}>
              Productos
            </a>
            <span aria-hidden="true">/</span>
            <strong>{product.name}</strong>
          </nav>

          <section className="pdp-hero-grid" aria-label={product.name}>
            <div className="pdp-media-col">
              <div className="pdp-photo-frame">
                <img
                  src={`${assetBase}/${product.image}`}
                  alt={`${product.name} (${product.presentation})`}
                  referrerPolicy="no-referrer"
                />
                <span className="pdp-species-badge">
                  <PawMiniIcon />
                  <span>{sheet.speciesBadge}</span>
                </span>
                {onToggleFavorite && (
                  <button
                    type="button"
                    className={`pdp-fav-btn${isFavorite ? " is-active" : ""}`}
                    aria-label={
                      isFavorite
                        ? `Quitar ${product.name} de favoritos`
                        : `Añadir ${product.name} a favoritos`
                    }
                    aria-pressed={isFavorite}
                    onClick={() => onToggleFavorite(product)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M12 20.6S4 15.1 4 9.2C4 6.4 6.2 4.3 8.9 4.3c1.5 0 2.6.7 3.1 1.6.5-.9 1.6-1.6 3.1-1.6 2.7 0 4.9 2.1 4.9 4.9 0 5.9-8 11.4-8 11.4Z"
                        fill={isFavorite ? "#F0440D" : "none"}
                        stroke="#F0440D"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                )}
              </div>

              <button
                type="button"
                className="pdp-3d-bar"
                onClick={() => onOpen3D?.(product)}
              >
                <span className="pdp-3d-bar-left">
                  <CubeIcon />
                  <span>Ver en 3D</span>
                </span>
                <span className="pdp-3d-badge">360° · Vista interactiva</span>
              </button>
              <p className="pdp-3d-caption">Gíralo, acércate y descubre cada detalle.</p>
            </div>

            <div className="pdp-buy-col">
              <span className="pdp-category-badge">{sheet.categoryBadge}</span>

              <div className="pdp-title-wrap">
                <h1>{product.name}</h1>
                <ProductSparks side="right" />
              </div>

              <p className="pdp-short-desc">{sheet.shortDescription}</p>

              <div className="pdp-rating-row" aria-label={`Calificación ${product.rating}`}>
                <StarRow />
                <span>{product.rating}</span>
              </div>

              <div className="pdp-price">{product.price}</div>

              <div className="pdp-meta-block">
                <span className="pdp-meta-label">Presentación</span>
                <div className="pdp-meta-pills">
                  <span className="pdp-presentation-pill">
                    <span>{product.presentation}</span>
                    <CheckMiniIcon />
                  </span>
                  <span className="pdp-availability-pill">
                    <CheckMiniIcon />
                    <span>{product.availability}</span>
                  </span>
                </div>
              </div>

              <p className="pdp-usage-note">{sheet.usageNote}</p>

              <div className="pdp-buy-row">
                <div className="pdp-qty-stepper" aria-label="Selector de cantidad">
                  <button
                    type="button"
                    aria-label="Disminuir cantidad"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  >
                    −
                  </button>
                  <span aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    onClick={() => setQuantity((current) => Math.min(99, current + 1))}
                  >
                    +
                  </button>
                </div>

                <button type="button" className="pdp-add-btn" onClick={handleAdd}>
                  <img src={`${assetBase}/4bd98.svg`} alt="" />
                  <span>Agregar al carrito</span>
                </button>
              </div>

              {addedQty !== null && (
                <div className="pdp-added-feedback" role="status">
                  <span>
                    Agregaste {addedQty} {addedQty === 1 ? "unidad" : "unidades"} de {product.name} al
                    carrito.
                  </span>
                  <button type="button" onClick={onCartOpen}>
                    Ver carrito →
                  </button>
                </div>
              )}

              <div className="pdp-shipping-info">
                <TruckIcon />
                <div>
                  <strong>Lo llevamos hasta ti</strong>
                  <span>Envíos a todo el Perú. Calcula el costo en el carrito.</span>
                </div>
              </div>

              <div className="pdp-trust-strip">
                <span>
                  <LockIcon />
                  Compra segura
                </span>
                <span className="pdp-trust-sep" aria-hidden="true" />
                <span>
                  <PawMiniIcon />
                  Pensado para tu bienestar
                </span>
              </div>
            </div>
          </section>

          <section className="pdp-feature-grid" aria-label="Recursos del producto">
            <article className="pdp-feature-card is-blue">
              <div className="pdp-feature-copy">
                <h2>
                  Descubre su
                  <br />
                  etiqueta en <mark>3D</mark>
                </h2>
                <p>Explora el envase, conoce sus ingredientes y entiende su uso.</p>
                <span className="pdp-resource-status">Vista 360° interactiva disponible</span>
                <button
                  type="button"
                  className="pdp-feature-btn"
                  onClick={() => onOpen3D?.(product)}
                >
                  <span>Ver en 3D</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
              <div className="pdp-feature-media is-bottle">
                <img
                  src={`${assetBase}/5cc0c.png`}
                  alt={`Vista ilustrativa de envase 3D para ${product.name}`}
                  referrerPolicy="no-referrer"
                />
              </div>
            </article>

            <article className="pdp-feature-card is-coral">
              <div className="pdp-feature-copy">
                <h2>
                  Aprende a
                  <br />
                  <mark>usarlo</mark>
                </h2>
                <p>{sheet.tutorialCardText}</p>
                <span className="pdp-resource-status">
                  {sheet.hasTutorialResource
                    ? "Videotutorial disponible"
                    : "Videotutorial aún no disponible"}
                </span>
                <button
                  type="button"
                  className="pdp-feature-btn"
                  onClick={() => onOpenTutorial?.(product)}
                >
                  <span>Ver tutorial</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
              <div className="pdp-feature-media is-thumb">
                <img
                  src={`${assetBase}/${product.image}`}
                  alt={`Referencia de ${product.name}`}
                  referrerPolicy="no-referrer"
                />
              </div>
            </article>
          </section>

          <section className="pdp-info-section" aria-labelledby="pdp-info-heading">
            <div className="pdp-info-heading">
              <ProductSparks side="left" />
              <h2 id="pdp-info-heading">Información del producto</h2>
            </div>

            <div className="pdp-accordion-list">
              {sheet.accordions.map((item) => {
                const isOpen = Boolean(openAccordions[item.id]);
                const bodyId = `pdp-acc-${product.id}-${item.id}`;
                return (
                  <article className={`pdp-accordion-item${isOpen ? " is-open" : ""}`} key={item.id}>
                    <button
                      type="button"
                      className="pdp-accordion-trigger"
                      aria-expanded={isOpen}
                      aria-controls={bodyId}
                      onClick={() => toggleAccordion(item.id)}
                    >
                      <span>{item.title}</span>
                      <span className="pdp-accordion-symbol" aria-hidden="true">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pdp-accordion-body" id={bodyId}>
                        <p>{item.content}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        <section className="pdp-vet-cta" aria-labelledby="pdp-vet-cta-heading">
          <svg
            className="pdp-vet-waves"
            viewBox="0 0 1440 420"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 326 C 210 296, 430 340, 720 302 C 980 268, 1220 278, 1440 318 L 1440 420 L 0 420 Z"
              fill="#F97530"
            />
            <path
              d="M0 398 C 220 356, 460 396, 760 382 C 1030 368, 1260 326, 1440 338 L 1440 420 L 0 420 Z"
              fill="#02694E"
            />
          </svg>

          <div className="pdp-vet-inner">
            <div className="pdp-vet-copy">
              <div className="pdp-vet-heading">
                <ProductSparks side="left" />
                <h2 id="pdp-vet-cta-heading">
                  ¿Tienes dudas sobre este producto?
                </h2>
              </div>
              <p>Consulta con nuestro equipo antes de elegir.</p>
              <a
                className="pdp-vet-btn"
                href="/ayuda?panel=orientacion"
                onClick={(event) => navigateTo(event, "/ayuda?panel=orientacion")}
              >
                <span>Solicitar orientación</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>

            <div className="pdp-vet-art">
              <img
                src={`${assetBase}/product-vet-cta.png`}
                alt="Médica veterinaria junto a un golden retriever"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </section>
      </main>

      <FooterComponent showNewsletter={false} />
    </div>
  );
}
