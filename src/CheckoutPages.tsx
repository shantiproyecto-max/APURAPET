import { useEffect, useRef, useState, type ComponentType, type FormEvent, type MouseEvent } from "react";
import type { CatalogProduct } from "./productSheetsData";
import type { SavedAddress, SavedPaymentMethod } from "./accountTypes";
import {
  type CartItem,
  type ConfirmedOrder,
  type DeliveryFormData,
  type DeliveryFormErrors,
  type PaymentMethod,
  type ReceiptType,
  DEPARTAMENTOS,
  formatCardExpiryInput,
  formatCardNumberInput,
  formatDeliveryAddress,
  formatSoles,
  generateDemoOrderNumber,
  getDistritos,
  getProductCategoryLabel,
  getProvincias,
  getShippingForLocation,
  parsePriceSoles,
  validateDeliveryForm,
} from "./checkoutData";

export type CheckoutStep = "carrito" | "entrega" | "pago" | "confirmacion";

export type CheckoutOrderEmailStatus = {
  orderNumber: string;
  emailSent: boolean;
  warning?: string;
};

export type CheckoutOrderConfirmResult = {
  saved: boolean;
  emailSent: boolean;
  warning?: string;
  errorMessage?: string;
};

type CheckoutPageProps = {
  step: CheckoutStep;
  assetBase: string;
  cartItems: CartItem[];
  cartCount: number;
  favoriteCount: number;
  delivery: DeliveryFormData;
  confirmedOrder: ConfirmedOrder | null;
  orderEmailStatus?: CheckoutOrderEmailStatus | null;
  savedAddresses?: SavedAddress[];
  savedPaymentMethods?: SavedPaymentMethod[];
  onCartOpen: () => void;
  onFavoritesOpen: () => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onDeliveryChange: (next: DeliveryFormData) => void;
  onConfirmOrder: (order: ConfirmedOrder) => Promise<CheckoutOrderConfirmResult>;
  onRetryOrderEmail?: (orderNumber: string) => Promise<void>;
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

/* Inline clean SVG icons matching the visual references */

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
      <path d="M3.2 8.4 6.5 11.6 12.8 4.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M3.8 5.5h12.4M7.5 5.5V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5" strokeLinecap="round" />
      <path d="M5.5 5.5l.8 10.2a1.4 1.4 0 0 0 1.4 1.3h4.6a1.4 1.4 0 0 0 1.4-1.3l.8-10.2" strokeLinejoin="round" />
      <path d="M8.5 8.8v5M11.5 8.8v5" strokeLinecap="round" />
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

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path
        d="M12 21s-6.5-5.6-6.5-11.2a6.5 6.5 0 1 1 13 0C18.5 15.4 12 21 12 21Z"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.8" r="2.3" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M13.8 3.6a1.8 1.8 0 0 1 2.6 2.6L7.2 15.4l-3.6.9.9-3.6 9.3-9.1Z" strokeLinejoin="round" />
    </svg>
  );
}

function InfoCircleIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="10" cy="10" r="7.6" />
      <path d="M10 9v4.5M10 6.5h.01" strokeLinecap="round" />
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M10 2.5 16.5 5v4.8c0 4.2-2.8 6.8-6.5 7.9-3.7-1.1-6.5-3.7-6.5-7.9V5L10 2.5Z" strokeLinejoin="round" />
      <path d="m7.2 10.1 2 2 3.7-3.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CardMiniIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
      <path d="M2.5 8.5h15" />
    </svg>
  );
}

function CheckCircleMiniIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" />
      <path d="m7 10.2 2 2 4-4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path
        d="M5 3.2h10v13.6l-2.2-1.4-1.8 1.4-2-1.4-1.8 1.4L5 16.8V3.2Z"
        strokeLinejoin="round"
      />
      <path d="M7.5 7.2h5M7.5 10.2h5M7.5 13.2h3.2" strokeLinecap="round" />
    </svg>
  );
}

function EmptyCartArt() {
  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true">
      <circle cx="44" cy="44" r="42" fill="#E8F2EC" />
      <path
        d="M23 28h7l6.2 24.5a3 3 0 0 0 2.9 2.3h20.4a3 3 0 0 0 2.9-2.2l3.8-15.6H32.5"
        stroke="#0B5C44"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="39.5" cy="62.5" r="3.2" fill="#F0440D" />
      <circle cx="57.5" cy="62.5" r="3.2" fill="#F0440D" />
    </svg>
  );
}

const STEP_LIST: { id: CheckoutStep; number: number; label: string; path: string }[] = [
  { id: "carrito", number: 1, label: "Carrito", path: "/carrito" },
  { id: "entrega", number: 2, label: "Entrega", path: "/carrito/entrega" },
  { id: "pago", number: 3, label: "Pago", path: "/carrito/pago" },
  { id: "confirmacion", number: 4, label: "Confirmación", path: "/carrito/confirmacion" },
];

function CheckoutBreadcrumb({
  step,
  navigateTo,
}: {
  step: CheckoutStep;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  return (
    <nav className="chk-breadcrumb" aria-label="Ruta de navegación">
      <a href="/" onClick={(e) => navigateTo(e, "/")}>
        Inicio
      </a>
      <span aria-hidden="true">/</span>
      {step === "carrito" && <strong aria-current="page">Carrito</strong>}
      {step === "entrega" && (
        <>
          <a href="/carrito" onClick={(e) => navigateTo(e, "/carrito")}>
            Carrito
          </a>
          <span aria-hidden="true">/</span>
          <strong aria-current="page">Entrega</strong>
        </>
      )}
      {step === "pago" && (
        <>
          <a href="/carrito" onClick={(e) => navigateTo(e, "/carrito")}>
            Carrito
          </a>
          <span aria-hidden="true">/</span>
          <strong aria-current="page">Pago</strong>
        </>
      )}
      {step === "confirmacion" && <strong aria-current="page">Pedido confirmado</strong>}
    </nav>
  );
}

function CheckoutStepper({
  step,
  canNavigateBack,
  onStepClick,
}: {
  step: CheckoutStep;
  canNavigateBack: boolean;
  onStepClick: (path: string) => void;
}) {
  const activeIndex = STEP_LIST.findIndex((item) => item.id === step);
  const activeStep = STEP_LIST[activeIndex] ?? STEP_LIST[0];
  const isConfirmation = step === "confirmacion";

  return (
    <>
      <ol className="chk-stepper" aria-label="Progreso de compra">
        {STEP_LIST.map((item, idx) => {
          const isDone = isConfirmation ? true : idx < activeIndex;
          const isActive = !isConfirmation && idx === activeIndex;
          const isClickable = canNavigateBack && !isConfirmation && idx < activeIndex;

          const badgeContent = isDone ? <CheckIcon /> : item.number;

          return (
            <li
              key={item.id}
              className={`chk-step${isActive ? " is-active" : ""}${isDone ? " is-done" : ""}`}
              aria-current={isActive || (isConfirmation && item.id === "confirmacion") ? "step" : undefined}
            >
              {idx > 0 && <span className="chk-step-line" aria-hidden="true" />}
              {isClickable ? (
                <button
                  type="button"
                  className="chk-step-btn"
                  onClick={() => onStepClick(item.path)}
                >
                  <span className="chk-step-circle">{badgeContent}</span>
                  <span className="chk-step-label">{item.label}</span>
                </button>
              ) : (
                <div className="chk-step-node">
                  <span className="chk-step-circle">{badgeContent}</span>
                  <span className="chk-step-label">{item.label}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="chk-mobile-progress" aria-label="Progreso de compra">
        <div className="chk-mobile-progress-head">
          <span className="chk-mobile-step-text">
            Paso {activeStep.number} de {STEP_LIST.length} · {activeStep.label}
          </span>
          {canNavigateBack && !isConfirmation && activeIndex > 0 && (
            <button
              type="button"
              className="chk-mobile-prev-btn"
              onClick={() => onStepClick(STEP_LIST[activeIndex - 1].path)}
            >
              ← {STEP_LIST[activeIndex - 1].label}
            </button>
          )}
        </div>
        <div
          className="chk-mobile-progress-track"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={STEP_LIST.length}
          aria-valuenow={activeStep.number}
          aria-valuetext={`Paso ${activeStep.number} de ${STEP_LIST.length}: ${activeStep.label}`}
        >
          {STEP_LIST.map((item, idx) => {
            const isDone = isConfirmation ? true : idx < activeIndex;
            const isActive = !isConfirmation && idx === activeIndex;
            const isClickable = canNavigateBack && !isConfirmation && idx < activeIndex;
            return isClickable ? (
              <button
                key={item.id}
                type="button"
                aria-label={`Volver al paso ${item.number}: ${item.label}`}
                className={`chk-mobile-progress-seg${isDone ? " is-done" : ""}${isActive ? " is-active" : ""}`}
                onClick={() => onStepClick(item.path)}
              />
            ) : (
              <span
                key={item.id}
                className={`chk-mobile-progress-seg${isDone ? " is-done" : ""}${isActive ? " is-active" : ""}`}
              />
            );
          })}
        </div>
      </div>
    </>
  );
}

/* ==================== STEP 1: CARRITO ==================== */

function CartStep({
  assetBase,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onOpenProduct,
  onContinue,
  navigateTo,
}: {
  assetBase: string;
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onOpenProduct: (product: CatalogProduct) => void;
  onContinue: () => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  const totalUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + parsePriceSoles(item.product.price) * item.quantity,
    0,
  );

  return (
    <div className="chk-step-wrap">
      <div className="chk-header-block">
        <h1>Tu carrito</h1>
        <p className="chk-subtitle">Revisa tus productos antes de continuar.</p>
        {cartItems.length > 0 && (
          <p className="chk-count-label">
            {totalUnits} {totalUnits === 1 ? "producto." : "productos."}
          </p>
        )}
      </div>

      {cartItems.length === 0 ? (
        <section className="chk-empty-card" aria-label="Carrito vacío">
          <div className="chk-empty-art">
            <EmptyCartArt />
          </div>
          <h2>Tu carrito está vacío</h2>
          <p>
            Aún no has agregado productos. Explora nuestro catálogo para elegir lo mejor para el
            cuidado de tu mascota.
          </p>
          <a
            href="/productos#catalogo"
            className="chk-primary-btn chk-empty-btn"
            onClick={(e) => navigateTo(e, "/productos#catalogo")}
          >
            <span>Explorar catálogo</span>
            <span aria-hidden="true">→</span>
          </a>
        </section>
      ) : (
        <>
          <div className="chk-grid">
            <section className="chk-card chk-cart-table-card" aria-label="Productos en tu carrito">
              <div className="chk-table-head" aria-hidden="true">
                <span>Producto</span>
                <span>Precio</span>
                <span>Cantidad</span>
                <span>Subtotal</span>
              </div>

              <div className="chk-cart-rows">
                {cartItems.map(({ product, quantity }) => {
                  const unitPrice = parsePriceSoles(product.price);
                  const lineTotal = unitPrice * quantity;
                  const categoryLabel = getProductCategoryLabel(product);

                  return (
                    <article className="chk-cart-row" key={product.id}>
                      <div className="chk-cart-product">
                        <img src={`${assetBase}/${product.image}`} alt={product.name} />
                        <div className="chk-cart-product-info">
                          {product.hasDetailSheet ? (
                            <button
                              type="button"
                              className="chk-product-name-btn"
                              onClick={() => onOpenProduct(product)}
                            >
                              {product.name}
                            </button>
                          ) : (
                            <strong>{product.name}</strong>
                          )}
                          <span className="chk-product-cat">{categoryLabel}</span>
                          <button
                            type="button"
                            className="chk-remove-btn"
                            aria-label={`Eliminar ${product.name} del carrito`}
                            onClick={() => onRemoveItem(product.id)}
                          >
                            <TrashIcon />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      </div>

                      <div className="chk-cart-cell chk-cart-unit" data-label="Precio">
                        <span>{formatSoles(unitPrice)}</span>
                      </div>

                      <div className="chk-cart-cell chk-cart-qty" data-label="Cantidad">
                        <div className="chk-qty-box" aria-label={`Cantidad de ${product.name}`}>
                          <button
                            type="button"
                            className="chk-qty-minus"
                            aria-label={`Disminuir cantidad de ${product.name}`}
                            disabled={quantity <= 1}
                            onClick={() => onUpdateQuantity(product.id, -1)}
                          >
                            −
                          </button>
                          <span className="chk-qty-value" aria-live="polite">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            className="chk-qty-plus"
                            aria-label={`Aumentar cantidad de ${product.name}`}
                            onClick={() => onUpdateQuantity(product.id, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="chk-cart-cell chk-cart-subtotal" data-label="Subtotal">
                        <strong>{formatSoles(lineTotal)}</strong>
                        {quantity > 1 && (
                          <span className="chk-mobile-unit-hint">{formatSoles(unitPrice)} c/u</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <aside className="chk-card chk-summary-card" aria-label="Resumen de compra">
              <h2>Resumen de compra</h2>

              <div className="chk-summary-rows">
                <div className="chk-summary-row">
                  <span>
                    Subtotal ({totalUnits} {totalUnits === 1 ? "producto" : "productos"})
                  </span>
                  <strong className="is-accent">{formatSoles(subtotal)}</strong>
                </div>
                <div className="chk-summary-row">
                  <span>Envío</span>
                  <span className="is-muted">Por calcular</span>
                </div>
              </div>

              <div className="chk-summary-divider" />

              <div className="chk-summary-total">
                <strong>Total sin envío</strong>
                <strong>{formatSoles(subtotal)}</strong>
              </div>
              <p className="chk-summary-note">
                El costo de envío se calculará al ingresar tu dirección.
              </p>

              <button type="button" className="chk-primary-btn" onClick={onContinue}>
                <span>Continuar con la compra</span>
                <span aria-hidden="true">→</span>
              </button>

              <div className="chk-secure-note">
                <LockIcon />
                <span>Compra segura</span>
              </div>
            </aside>
          </div>

          <div className="chk-back-row">
            <a
              href="/productos#catalogo"
              className="chk-back-link"
              onClick={(e) => navigateTo(e, "/productos#catalogo")}
            >
              <span aria-hidden="true">←</span>
              <span>Seguir comprando</span>
            </a>
          </div>
        </>
      )}
    </div>
  );
}

/* ==================== SHARED ORDER SUMMARY FOR STEPS 2 & 3 ==================== */

function CheckoutItemsSummary({
  assetBase,
  cartItems,
  editPath,
  onEditCart,
}: {
  assetBase: string;
  cartItems: CartItem[];
  editPath?: string;
  onEditCart?: () => void;
}) {
  return (
    <>
      <div className="chk-mini-items">
        {cartItems.map(({ product, quantity }) => {
          const lineTotal = parsePriceSoles(product.price) * quantity;
          return (
            <div className="chk-mini-item" key={product.id}>
              <img src={`${assetBase}/${product.image}`} alt={product.name} />
              <div className="chk-mini-item-info">
                <strong>{product.name}</strong>
                <span>Cantidad: {quantity}</span>
              </div>
              <span className="chk-mini-item-price">{formatSoles(lineTotal)}</span>
            </div>
          );
        })}
      </div>

      {editPath && onEditCart && (
        <button type="button" className="chk-edit-cart-link" onClick={onEditCart}>
          <PencilIcon />
          <span>Editar carrito</span>
        </button>
      )}
    </>
  );
}

/* ==================== STEP 2: ENTREGA ==================== */

function DeliveryStep({
  assetBase,
  cartItems,
  delivery,
  savedAddresses = [],
  onDeliveryChange,
  onBackToCart,
  onContinueToPay,
  navigateTo,
}: {
  assetBase: string;
  cartItems: CartItem[];
  delivery: DeliveryFormData;
  savedAddresses?: SavedAddress[];
  onDeliveryChange: (next: DeliveryFormData) => void;
  onBackToCart: () => void;
  onContinueToPay: () => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  const [errors, setErrors] = useState<DeliveryFormErrors>({});
  const [selectedAddressId, setSelectedAddressId] = useState<string>("custom");

  useEffect(() => {
    const isEmpty =
      !delivery.nombre.trim() &&
      !delivery.direccion.trim() &&
      !delivery.distrito.trim();
    if (isEmpty && savedAddresses.length > 0) {
      const def = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
      setSelectedAddressId(def.id);
      onDeliveryChange({
        nombre: def.nombre,
        apellidos: def.apellidos,
        correo: def.correo,
        celular: def.celular,
        departamento: def.departamento,
        provincia: def.provincia,
        distrito: def.distrito,
        direccion: def.direccion,
        interior: def.interior,
        referencia: def.referencia,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedAddresses]);

  const provincias = getProvincias(delivery.departamento);
  const distritos = getDistritos(delivery.departamento, delivery.provincia);
  const shipping = getShippingForLocation(
    delivery.departamento,
    delivery.provincia,
    delivery.distrito,
  );

  const subtotal = cartItems.reduce(
    (sum, item) => sum + parsePriceSoles(item.product.price) * item.quantity,
    0,
  );
  const total = subtotal + (shipping ? shipping.cost : 0);

  const updateField = <K extends keyof DeliveryFormData>(field: K, value: DeliveryFormData[K]) => {
    const next: DeliveryFormData = { ...delivery, [field]: value };

    if (field === "departamento") {
      next.provincia = "";
      next.distrito = "";
    } else if (field === "provincia") {
      next.distrito = "";
    }

    onDeliveryChange(next);

    if (errors[field] || field === "departamento" || field === "provincia") {
      setErrors((current) => {
        const copy = { ...current };
        delete copy[field];
        if (field === "departamento") {
          delete copy.provincia;
          delete copy.distrito;
        }
        if (field === "provincia") {
          delete copy.distrito;
        }
        return copy;
      });
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validateDeliveryForm(delivery);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstKey = Object.keys(validationErrors)[0];
      const target = document.getElementById(`chk-field-${firstKey}`);
      target?.focus();
      return;
    }
    setErrors({});
    onContinueToPay();
  };

  return (
    <div className="chk-step-wrap">
      <div className="chk-header-block">
        <h1>Datos de entrega</h1>
        <p className="chk-subtitle">Indícanos dónde quieres recibir tu pedido.</p>
      </div>

      <form className="chk-grid" onSubmit={handleSubmit} noValidate>
        <section className="chk-card chk-form-card" aria-label="Formulario de datos de entrega">
          {savedAddresses.length > 0 && (
            <div className="chk-saved-picker" aria-label="Direcciones guardadas en tu cuenta">
              <strong>Elegir una dirección guardada</strong>
              <div className="chk-saved-chips">
                {savedAddresses.map((addr) => {
                  const active = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      className={`chk-saved-chip${active ? " is-active" : ""}`}
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        setErrors({});
                        onDeliveryChange({
                          nombre: addr.nombre,
                          apellidos: addr.apellidos,
                          correo: addr.correo,
                          celular: addr.celular,
                          departamento: addr.departamento,
                          provincia: addr.provincia,
                          distrito: addr.distrito,
                          direccion: addr.direccion,
                          interior: addr.interior,
                          referencia: addr.referencia,
                        });
                      }}
                    >
                      <strong>{addr.label}</strong>
                      <span>
                        {addr.direccion}, {addr.distrito}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={`chk-saved-chip is-custom${selectedAddressId === "custom" ? " is-active" : ""}`}
                  onClick={() => setSelectedAddressId("custom")}
                >
                  <strong>+ Otra dirección</strong>
                  <span>Editar o ingresar manualmente</span>
                </button>
              </div>
            </div>
          )}
          <div className="chk-form-section">
            <h2>Datos de contacto</h2>
            <div className="chk-field-grid is-two">
              <div className={`chk-field${errors.nombre ? " has-error" : ""}`}>
                <label htmlFor="chk-field-nombre">
                  Nombre <span>*</span>
                </label>
                <input
                  id="chk-field-nombre"
                  type="text"
                  placeholder="Tu nombre"
                  value={delivery.nombre}
                  aria-invalid={Boolean(errors.nombre)}
                  onChange={(e) => updateField("nombre", e.target.value)}
                />
                {errors.nombre && (
                  <p className="chk-error-msg" role="alert">
                    {errors.nombre}
                  </p>
                )}
              </div>

              <div className={`chk-field${errors.apellidos ? " has-error" : ""}`}>
                <label htmlFor="chk-field-apellidos">
                  Apellidos <span>*</span>
                </label>
                <input
                  id="chk-field-apellidos"
                  type="text"
                  placeholder="Tus apellidos"
                  value={delivery.apellidos}
                  aria-invalid={Boolean(errors.apellidos)}
                  onChange={(e) => updateField("apellidos", e.target.value)}
                />
                {errors.apellidos && (
                  <p className="chk-error-msg" role="alert">
                    {errors.apellidos}
                  </p>
                )}
              </div>

              <div className={`chk-field${errors.correo ? " has-error" : ""}`}>
                <label htmlFor="chk-field-correo">
                  Correo electrónico <span>*</span>
                </label>
                <input
                  id="chk-field-correo"
                  type="email"
                  placeholder="nombre@correo.com"
                  value={delivery.correo}
                  aria-invalid={Boolean(errors.correo)}
                  onChange={(e) => updateField("correo", e.target.value)}
                />
                {errors.correo && (
                  <p className="chk-error-msg" role="alert">
                    {errors.correo}
                  </p>
                )}
              </div>

              <div className={`chk-field${errors.celular ? " has-error" : ""}`}>
                <label htmlFor="chk-field-celular">
                  Celular <span>*</span>
                </label>
                <input
                  id="chk-field-celular"
                  type="tel"
                  inputMode="numeric"
                  placeholder="9 dígitos"
                  maxLength={12}
                  value={delivery.celular}
                  aria-invalid={Boolean(errors.celular)}
                  onChange={(e) => updateField("celular", e.target.value.replace(/[^\d\s]/g, ""))}
                />
                {errors.celular && (
                  <p className="chk-error-msg" role="alert">
                    {errors.celular}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="chk-form-section">
            <h2>Dirección de entrega</h2>
            <div className="chk-field-grid is-three">
              <div className={`chk-field${errors.departamento ? " has-error" : ""}`}>
                <label htmlFor="chk-field-departamento">
                  Departamento <span>*</span>
                </label>
                <select
                  id="chk-field-departamento"
                  value={delivery.departamento}
                  aria-invalid={Boolean(errors.departamento)}
                  onChange={(e) => updateField("departamento", e.target.value)}
                >
                  <option value="">Selecciona</option>
                  {DEPARTAMENTOS.map((dep) => (
                    <option key={dep} value={dep}>
                      {dep}
                    </option>
                  ))}
                </select>
                {errors.departamento && (
                  <p className="chk-error-msg" role="alert">
                    {errors.departamento}
                  </p>
                )}
              </div>

              <div className={`chk-field${errors.provincia ? " has-error" : ""}`}>
                <label htmlFor="chk-field-provincia">
                  Provincia <span>*</span>
                </label>
                <select
                  id="chk-field-provincia"
                  value={delivery.provincia}
                  disabled={!delivery.departamento}
                  aria-invalid={Boolean(errors.provincia)}
                  onChange={(e) => updateField("provincia", e.target.value)}
                >
                  <option value="">Selecciona</option>
                  {provincias.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
                {errors.provincia && (
                  <p className="chk-error-msg" role="alert">
                    {errors.provincia}
                  </p>
                )}
              </div>

              <div className={`chk-field${errors.distrito ? " has-error" : ""}`}>
                <label htmlFor="chk-field-distrito">
                  Distrito <span>*</span>
                </label>
                <select
                  id="chk-field-distrito"
                  value={delivery.distrito}
                  disabled={!delivery.provincia}
                  aria-invalid={Boolean(errors.distrito)}
                  onChange={(e) => updateField("distrito", e.target.value)}
                >
                  <option value="">Selecciona</option>
                  {distritos.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
                {errors.distrito && (
                  <p className="chk-error-msg" role="alert">
                    {errors.distrito}
                  </p>
                )}
              </div>
            </div>

            <div className="chk-field-grid is-one">
              <div className={`chk-field${errors.direccion ? " has-error" : ""}`}>
                <label htmlFor="chk-field-direccion">
                  Dirección <span>*</span>
                </label>
                <input
                  id="chk-field-direccion"
                  type="text"
                  placeholder="Calle, número y urbanización"
                  value={delivery.direccion}
                  aria-invalid={Boolean(errors.direccion)}
                  onChange={(e) => updateField("direccion", e.target.value)}
                />
                {errors.direccion && (
                  <p className="chk-error-msg" role="alert">
                    {errors.direccion}
                  </p>
                )}
              </div>
            </div>

            <div className="chk-field-grid is-two">
              <div className="chk-field">
                <label htmlFor="chk-field-interior">
                  Departamento, piso o interior <small>(opcional)</small>
                </label>
                <input
                  id="chk-field-interior"
                  type="text"
                  placeholder="Ej. Dpto. 301, piso 3"
                  value={delivery.interior}
                  onChange={(e) => updateField("interior", e.target.value)}
                />
              </div>

              <div className="chk-field">
                <label htmlFor="chk-field-referencia">
                  Referencia <small>(opcional)</small>
                </label>
                <input
                  id="chk-field-referencia"
                  type="text"
                  placeholder="Ej. Frente al parque, al lado de la farmacia"
                  value={delivery.referencia}
                  onChange={(e) => updateField("referencia", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="chk-form-section">
            <h2>Método de entrega</h2>
            <div className={`chk-shipping-banner${shipping ? " is-resolved" : ""}`} aria-live="polite">
              <div className="chk-shipping-banner-left">
                <TruckIcon />
                {shipping ? (
                  <div className="chk-shipping-details">
                    <strong>
                      {shipping.label} · {shipping.eta}
                    </strong>
                    <span>
                      Destino: {delivery.distrito}, {delivery.provincia}, {delivery.departamento}
                    </span>
                  </div>
                ) : (
                  <span>Ingresa tu ubicación para consultar el costo y plazo de entrega.</span>
                )}
              </div>
              {shipping && <strong className="chk-shipping-cost">{formatSoles(shipping.cost)}</strong>}
            </div>

            <div className="chk-form-footnotes">
              <p>Los campos con * son obligatorios.</p>
              <p>Cobertura y tarifa de ejemplo: Lima, Callao y Arequipa.</p>
            </div>
          </div>
        </section>

        <aside className="chk-card chk-summary-card" aria-label="Resumen de tu pedido">
          <h2>Resumen de tu pedido</h2>

          <CheckoutItemsSummary
            assetBase={assetBase}
            cartItems={cartItems}
            editPath="/carrito"
            onEditCart={onBackToCart}
          />

          <div className="chk-summary-divider" />

          <div className="chk-summary-rows">
            <div className="chk-summary-row">
              <span>Subtotal</span>
              <strong className="is-accent">{formatSoles(subtotal)}</strong>
            </div>
            <div className="chk-summary-row">
              <span>{shipping ? shipping.label : "Envío"}</span>
              {shipping ? (
                <strong className="is-accent">{formatSoles(shipping.cost)}</strong>
              ) : (
                <span className="is-muted">Por calcular</span>
              )}
            </div>
          </div>

          <div className="chk-summary-divider" />

          <div className="chk-summary-total">
            <strong>{shipping ? "Total estimado" : "Total sin envío"}</strong>
            <strong>{formatSoles(total)}</strong>
          </div>
          <p className="chk-summary-note">
            {shipping
              ? `Incluye ${shipping.label.toLowerCase()} (${shipping.eta}).`
              : "El envío se calculará al completar tu dirección."}
          </p>

          <button type="submit" className="chk-primary-btn">
            <span>Continuar al pago</span>
            <span aria-hidden="true">→</span>
          </button>

          <p className="chk-privacy-note">
            <LockIcon />
            <span>
              Usaremos tus datos para gestionar tu pedido, conforme a nuestra{" "}
              <a
                href="/ayuda?documento=privacidad"
                onClick={(e) => navigateTo(e, "/ayuda?documento=privacidad")}
              >
                Política de privacidad
              </a>
              .
            </span>
          </p>
        </aside>
      </form>

      <div className="chk-back-row">
        <button type="button" className="chk-back-link" onClick={onBackToCart}>
          <span aria-hidden="true">←</span>
          <span>Volver al carrito</span>
        </button>
      </div>
    </div>
  );
}

/* ==================== STEP 3: PAGO Y REVISIÓN ==================== */

type PaymentErrors = {
  cardNumber?: string;
  cardHolder?: string;
  cardExpiry?: string;
  cardCvv?: string;
  yapePhone?: string;
  yapeCode?: string;
  dni?: string;
  ruc?: string;
  razonSocial?: string;
  acceptTerms?: string;
  address?: string;
  submit?: string;
};

function PaymentStep({
  assetBase,
  cartItems,
  delivery,
  savedPaymentMethods = [],
  onDeliveryChange,
  onBackToDelivery,
  onConfirmOrder,
  navigateTo,
}: {
  assetBase: string;
  cartItems: CartItem[];
  delivery: DeliveryFormData;
  savedPaymentMethods?: SavedPaymentMethod[];
  onDeliveryChange: (next: DeliveryFormData) => void;
  onBackToDelivery: () => void;
  onConfirmOrder: (order: ConfirmedOrder) => Promise<CheckoutOrderConfirmResult>;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const submitLockRef = useRef(false);
  // Payment data lives ONLY in memory in this component and is discarded on unmount or confirm.
  const [selectedSavedMethodId, setSelectedSavedMethodId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tarjeta");
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [yapePhone, setYapePhone] = useState("");
  const [yapeCode, setYapeCode] = useState("");

  const [receiptType, setReceiptType] = useState<ReceiptType>("boleta");
  const [dni, setDni] = useState("");
  const [ruc, setRuc] = useState("");
  const [razonSocial, setRazonSocial] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [errors, setErrors] = useState<PaymentErrors>({});

  const selectedSavedMethod =
    savedPaymentMethods.find((m) => m.id === selectedSavedMethodId) ?? null;

  // Inline editable delivery address inside Pago y revisión
  const [editingAddress, setEditingAddress] = useState(false);
  const [draftAddress, setDraftAddress] = useState<DeliveryFormData>(delivery);
  const [addressEditError, setAddressEditError] = useState("");

  useEffect(() => {
    setDraftAddress(delivery);
  }, [delivery]);

  // Discard in-memory payment fields explicitly on unmount
  useEffect(() => {
    return () => {
      setCardNumber("");
      setCardHolder("");
      setCardExpiry("");
      setCardCvv("");
      setYapePhone("");
      setYapeCode("");
    };
  }, []);

  const shipping = getShippingForLocation(
    delivery.departamento,
    delivery.provincia,
    delivery.distrito,
  ) ?? {
    label: "Envío estándar",
    eta: "2 a 4 días hábiles",
    cost: 10,
  };

  const subtotal = cartItems.reduce(
    (sum, item) => sum + parsePriceSoles(item.product.price) * item.quantity,
    0,
  );
  const total = subtotal + shipping.cost;

  const draftProvincias = getProvincias(draftAddress.departamento);
  const draftDistritos = getDistritos(draftAddress.departamento, draftAddress.provincia);

  const handleSaveInlineAddress = () => {
    const validation = validateDeliveryForm(draftAddress);
    if (Object.keys(validation).length > 0) {
      setAddressEditError(
        validation.direccion ||
          validation.departamento ||
          validation.provincia ||
          validation.distrito ||
          validation.nombre ||
          "Completa los campos obligatorios de la dirección.",
      );
      return;
    }
    setAddressEditError("");
    onDeliveryChange(draftAddress);
    setEditingAddress(false);
  };

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    setPaymentMethod(method);
    setErrors((current) => ({
      ...current,
      cardNumber: undefined,
      cardHolder: undefined,
      cardExpiry: undefined,
      cardCvv: undefined,
      yapePhone: undefined,
      yapeCode: undefined,
    }));
  };

  const clearError = (key: keyof PaymentErrors) => {
    if (errors[key]) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitLockRef.current || submittingOrder) return;

    if (editingAddress) {
      setErrors({ address: "Guarda o cancela la edición de tu dirección antes de confirmar." });
      return;
    }

    const nextErrors: PaymentErrors = {};

    if (!selectedSavedMethod) {
      if (paymentMethod === "tarjeta") {
        const cardDigits = cardNumber.replace(/\D/g, "");
        if (cardDigits.length < 13 || cardDigits.length > 16) {
          nextErrors.cardNumber = "Ingresa un número ficticio de 13 a 16 dígitos.";
        }
        if (cardHolder.trim().length < 2) {
          nextErrors.cardHolder = "Ingresa un nombre de titular de ejemplo.";
        }
        const expiryMatch = cardExpiry.match(/^(\d{2})\/(\d{2})$/);
        if (!expiryMatch) {
          nextErrors.cardExpiry = "Usa el formato MM/AA (ej. 12/29).";
        } else {
          const month = Number(expiryMatch[1]);
          if (month < 1 || month > 12) {
            nextErrors.cardExpiry = "El mes debe estar entre 01 y 12.";
          }
        }
        const cvvDigits = cardCvv.replace(/\D/g, "");
        if (cvvDigits.length < 3 || cvvDigits.length > 4) {
          nextErrors.cardCvv = "Ingresa 3 o 4 dígitos de prueba.";
        }
      } else {
        const yapeDigits = yapePhone.replace(/\D/g, "");
        const codeDigits = yapeCode.replace(/\D/g, "");
        if (yapeDigits.length !== 9) {
          nextErrors.yapePhone = "Ingresa un celular de prueba de 9 dígitos.";
        }
        if (codeDigits.length !== 6) {
          nextErrors.yapeCode = "Ingresa un código de aprobación de prueba de 6 dígitos.";
        }
      }
    }

    if (receiptType === "boleta") {
      const dniDigits = dni.replace(/\D/g, "");
      if (dniDigits.length !== 8) {
        nextErrors.dni = "Ingresa un DNI válido de 8 dígitos.";
      }
    } else {
      const rucDigits = ruc.replace(/\D/g, "");
      if (rucDigits.length !== 11) {
        nextErrors.ruc = "Ingresa un RUC válido de 11 dígitos.";
      }
      if (razonSocial.trim().length < 2) {
        nextErrors.razonSocial = "Ingresa la razón social.";
      }
    }

    if (!acceptTerms) {
      nextErrors.acceptTerms = "Debes aceptar los Términos y condiciones para continuar.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const order: ConfirmedOrder = {
      orderNumber: generateDemoOrderNumber(),
      createdAt: new Date().toISOString(),
      items: cartItems.map(({ product, quantity }) => {
        const unitPrice = parsePriceSoles(product.price);
        return {
          productId: product.id,
          name: product.name,
          image: product.image,
          unitPrice,
          quantity,
          lineSubtotal: unitPrice * quantity,
        };
      }),
      delivery: { ...delivery },
      shipping,
      subtotal,
      total,
      paymentMethod: selectedSavedMethod
        ? selectedSavedMethod.kind === "tarjeta"
          ? "tarjeta"
          : "yape"
        : paymentMethod,
      paymentMethodLabel: selectedSavedMethod
        ? selectedSavedMethod.kind === "tarjeta"
          ? `${selectedSavedMethod.alias} •••• ${selectedSavedMethod.last4} (demo)`
          : `${selectedSavedMethod.alias} (+51 ${selectedSavedMethod.phone} · demo)`
        : paymentMethod === "tarjeta"
          ? "Tarjeta"
          : "Yape",
      receiptType,
      receiptLabel: receiptType === "boleta" ? "Boleta" : "Factura",
    };

    // Discard all in-memory sensitive/payment inputs before completing
    setCardNumber("");
    setCardHolder("");
    setCardExpiry("");
    setCardCvv("");
    setYapePhone("");
    setYapeCode("");
    setDni("");
    setRuc("");
    setRazonSocial("");

    submitLockRef.current = true;
    setSubmittingOrder(true);
    setErrors({});
    try {
      const result = await onConfirmOrder(order);
      if (!result.saved) {
        setErrors({
          submit:
            result.errorMessage ||
            "No pudimos registrar tu pedido de prueba en este momento. Intenta nuevamente.",
        });
      }
    } finally {
      submitLockRef.current = false;
      setSubmittingOrder(false);
    }
  };

  return (
    <div className="chk-step-wrap">
      <div className="chk-header-block">
        <h1>Pago y revisión</h1>
        <p className="chk-subtitle">Elige cómo pagar y revisa tu pedido antes de confirmar.</p>
      </div>

      <form className="chk-grid" onSubmit={handleSubmit} noValidate>
        <div className="chk-left-stack">
          {/* Card 1: Editable delivery address */}
          <section className="chk-card chk-section-card" aria-label="Dirección de entrega">
            <div className="chk-card-head">
              <h2>Dirección de entrega</h2>
              {!editingAddress && (
                <button
                  type="button"
                  className="chk-inline-edit-btn"
                  onClick={() => {
                    setDraftAddress(delivery);
                    setAddressEditError("");
                    setEditingAddress(true);
                  }}
                >
                  <PencilIcon />
                  <span>Editar</span>
                </button>
              )}
            </div>

            {editingAddress ? (
              <div className="chk-inline-address-editor">
                <div className="chk-field-grid is-three">
                  <div className="chk-field">
                    <label htmlFor="chk-edit-dep">
                      Departamento <span>*</span>
                    </label>
                    <select
                      id="chk-edit-dep"
                      value={draftAddress.departamento}
                      onChange={(e) =>
                        setDraftAddress({
                          ...draftAddress,
                          departamento: e.target.value,
                          provincia: "",
                          distrito: "",
                        })
                      }
                    >
                      <option value="">Selecciona</option>
                      {DEPARTAMENTOS.map((dep) => (
                        <option key={dep} value={dep}>
                          {dep}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="chk-field">
                    <label htmlFor="chk-edit-prov">
                      Provincia <span>*</span>
                    </label>
                    <select
                      id="chk-edit-prov"
                      value={draftAddress.provincia}
                      disabled={!draftAddress.departamento}
                      onChange={(e) =>
                        setDraftAddress({
                          ...draftAddress,
                          provincia: e.target.value,
                          distrito: "",
                        })
                      }
                    >
                      <option value="">Selecciona</option>
                      {draftProvincias.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="chk-field">
                    <label htmlFor="chk-edit-dist">
                      Distrito <span>*</span>
                    </label>
                    <select
                      id="chk-edit-dist"
                      value={draftAddress.distrito}
                      disabled={!draftAddress.provincia}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, distrito: e.target.value })
                      }
                    >
                      <option value="">Selecciona</option>
                      {draftDistritos.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="chk-field-grid is-one">
                  <div className="chk-field">
                    <label htmlFor="chk-edit-dir">
                      Dirección <span>*</span>
                    </label>
                    <input
                      id="chk-edit-dir"
                      type="text"
                      value={draftAddress.direccion}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, direccion: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="chk-field-grid is-two">
                  <div className="chk-field">
                    <label htmlFor="chk-edit-int">Dpto., piso o interior</label>
                    <input
                      id="chk-edit-int"
                      type="text"
                      placeholder="Ej. Dpto. 301"
                      value={draftAddress.interior}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, interior: e.target.value })
                      }
                    />
                  </div>
                  <div className="chk-field">
                    <label htmlFor="chk-edit-ref">Referencia</label>
                    <input
                      id="chk-edit-ref"
                      type="text"
                      placeholder="Opcional"
                      value={draftAddress.referencia}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, referencia: e.target.value })
                      }
                    />
                  </div>
                </div>

                {addressEditError && (
                  <p className="chk-error-msg" role="alert">
                    {addressEditError}
                  </p>
                )}

                <div className="chk-inline-edit-actions">
                  <button
                    type="button"
                    className="chk-inline-save-btn"
                    onClick={handleSaveInlineAddress}
                  >
                    Guardar dirección
                  </button>
                  <button
                    type="button"
                    className="chk-inline-cancel-btn"
                    onClick={() => {
                      setDraftAddress(delivery);
                      setAddressEditError("");
                      setEditingAddress(false);
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="chk-address-preview">
                <div className="chk-address-row">
                  <span className="chk-pin-badge">
                    <PinIcon />
                  </span>
                  <div>
                    <strong>
                      {delivery.nombre} {delivery.apellidos}
                    </strong>
                    <p>{formatDeliveryAddress(delivery)}</p>
                    {delivery.referencia.trim() && (
                      <p className="chk-address-ref">Ref.: {delivery.referencia.trim()}</p>
                    )}
                  </div>
                </div>

                <div className="chk-shipping-pill">
                  <TruckIcon />
                  <span>
                    {shipping.label} · {shipping.eta}
                  </span>
                </div>
              </div>
            )}

            {errors.address && (
              <p className="chk-error-msg" role="alert">
                {errors.address}
              </p>
            )}
          </section>

          {/* Card 2: Payment method (Demo) */}
          <section className="chk-card chk-section-card" aria-label="Método de pago">
            <h2>Método de pago</h2>

            {savedPaymentMethods.length > 0 && (
              <div className="chk-saved-picker" aria-label="Métodos de pago guardados (demo)">
                <strong>Tus métodos guardados (demo)</strong>
                <div className="chk-saved-chips">
                  {savedPaymentMethods.map((pm) => {
                    const active = selectedSavedMethodId === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        className={`chk-saved-chip${active ? " is-active" : ""}`}
                        onClick={() => {
                          setSelectedSavedMethodId(pm.id);
                          setPaymentMethod(pm.kind === "tarjeta" ? "tarjeta" : "yape");
                          setErrors({});
                        }}
                      >
                        <strong>{pm.alias}</strong>
                        <span>
                          {pm.kind === "tarjeta" ? `•••• ${pm.last4}` : `+51 ${pm.phone}`}
                        </span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className={`chk-saved-chip is-custom${!selectedSavedMethodId ? " is-active" : ""}`}
                    onClick={() => setSelectedSavedMethodId("")}
                  >
                    <strong>+ Otro método de prueba</strong>
                    <span>Tarjeta o Yape manual</span>
                  </button>
                </div>
              </div>
            )}

            {selectedSavedMethod ? (
              <div className="chk-demo-notice" role="note">
                <InfoCircleIcon />
                <span>
                  Usarás el alias de demostración <strong>{selectedSavedMethod.alias}</strong>{" "}
                  ({selectedSavedMethod.kind === "tarjeta"
                    ? `•••• ${selectedSavedMethod.last4}`
                    : `+51 ${selectedSavedMethod.phone}`}). No se realizará ningún cobro real.
                </span>
              </div>
            ) : (
              <>
                <div className="chk-radio-list" role="radiogroup" aria-label="Opciones de pago">
                  <label className={`chk-radio-option${paymentMethod === "tarjeta" ? " is-selected" : ""}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "tarjeta"}
                      onChange={() => handlePaymentMethodChange("tarjeta")}
                    />
                    <span>Tarjeta de débito o crédito</span>
                  </label>

                  <label className={`chk-radio-option${paymentMethod === "yape" ? " is-selected" : ""}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "yape"}
                      onChange={() => handlePaymentMethodChange("yape")}
                    />
                    <span>Yape</span>
                  </label>
                </div>

                <div className="chk-demo-notice" role="note">
                  <InfoCircleIcon />
                  <span>
                    Pago de demostración. Usa datos ficticios. Ej.: 4242 4242 4242 4242, fecha futura y
                    CVV 123.
                  </span>
                </div>

                {paymentMethod === "tarjeta" ? (
              <div className="chk-payment-fields">
                <div className={`chk-field${errors.cardNumber ? " has-error" : ""}`}>
                  <label htmlFor="chk-card-number">
                    Número de tarjeta <span>*</span>
                  </label>
                  <input
                    id="chk-card-number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0000 0000 0000 0000"
                    value={cardNumber}
                    aria-invalid={Boolean(errors.cardNumber)}
                    onChange={(e) => {
                      setCardNumber(formatCardNumberInput(e.target.value));
                      clearError("cardNumber");
                    }}
                  />
                  {errors.cardNumber && (
                    <p className="chk-error-msg" role="alert">
                      {errors.cardNumber}
                    </p>
                  )}
                </div>

                <div className={`chk-field${errors.cardHolder ? " has-error" : ""}`}>
                  <label htmlFor="chk-card-holder">
                    Nombre del titular <span>*</span>
                  </label>
                  <input
                    id="chk-card-holder"
                    type="text"
                    autoComplete="off"
                    placeholder="Como aparece en tu tarjeta"
                    value={cardHolder}
                    aria-invalid={Boolean(errors.cardHolder)}
                    onChange={(e) => {
                      setCardHolder(e.target.value);
                      clearError("cardHolder");
                    }}
                  />
                  {errors.cardHolder && (
                    <p className="chk-error-msg" role="alert">
                      {errors.cardHolder}
                    </p>
                  )}
                </div>

                <div className="chk-field-grid is-two">
                  <div className={`chk-field${errors.cardExpiry ? " has-error" : ""}`}>
                    <label htmlFor="chk-card-expiry">
                      Fecha de vencimiento <span>*</span>
                    </label>
                    <input
                      id="chk-card-expiry"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="MM/AA"
                      maxLength={5}
                      value={cardExpiry}
                      aria-invalid={Boolean(errors.cardExpiry)}
                      onChange={(e) => {
                        setCardExpiry(formatCardExpiryInput(e.target.value));
                        clearError("cardExpiry");
                      }}
                    />
                    {errors.cardExpiry && (
                      <p className="chk-error-msg" role="alert">
                        {errors.cardExpiry}
                      </p>
                    )}
                  </div>

                  <div className={`chk-field${errors.cardCvv ? " has-error" : ""}`}>
                    <label htmlFor="chk-card-cvv">
                      CVV <span>*</span>
                    </label>
                    <input
                      id="chk-card-cvv"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="3 dígitos"
                      maxLength={4}
                      value={cardCvv}
                      aria-invalid={Boolean(errors.cardCvv)}
                      onChange={(e) => {
                        setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4));
                        clearError("cardCvv");
                      }}
                    />
                    {errors.cardCvv && (
                      <p className="chk-error-msg" role="alert">
                        {errors.cardCvv}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="chk-yape-box">
                <div className="chk-yape-header">
                  <div className="chk-yape-qr" aria-hidden="true">
                    <svg viewBox="0 0 64 64" fill="none">
                      <rect x="2" y="2" width="60" height="60" rx="10" fill="#fff" stroke="#0B5C44" strokeWidth="2" />
                      <rect x="10" y="10" width="16" height="16" rx="3" stroke="#0B5C44" strokeWidth="3" />
                      <rect x="15" y="15" width="6" height="6" fill="#0B5C44" />
                      <rect x="38" y="10" width="16" height="16" rx="3" stroke="#0B5C44" strokeWidth="3" />
                      <rect x="43" y="15" width="6" height="6" fill="#0B5C44" />
                      <rect x="10" y="38" width="16" height="16" rx="3" stroke="#0B5C44" strokeWidth="3" />
                      <rect x="15" y="43" width="6" height="6" fill="#0B5C44" />
                      <path d="M32 30h6v6h-6zM42 32h10v4H42zM34 42h8v10h-8zM46 44h8v8h-8z" fill="#0B5C44" />
                    </svg>
                  </div>
                  <div className="chk-yape-copy">
                    <strong>Simulación de pago con Yape</strong>
                    <p>
                      Ingresa un celular y código de aprobación ficticios para aprobar al instante{" "}
                      <strong>{formatSoles(total)}</strong> sin transferencias reales.
                    </p>
                    <button
                      type="button"
                      className="chk-yape-autofill"
                      onClick={() => {
                        setYapePhone(delivery.celular.replace(/\D/g, "").slice(0, 9) || "999888777");
                        setYapeCode("123456");
                        clearError("yapePhone");
                        clearError("yapeCode");
                      }}
                    >
                      Completar datos de prueba
                    </button>
                  </div>
                </div>

                <div className="chk-field-grid is-two">
                  <div className={`chk-field${errors.yapePhone ? " has-error" : ""}`}>
                    <label htmlFor="chk-yape-phone">
                      Celular Yape ficticio <span>*</span>
                    </label>
                    <input
                      id="chk-yape-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="999888777"
                      maxLength={9}
                      value={yapePhone}
                      aria-invalid={Boolean(errors.yapePhone)}
                      onChange={(e) => {
                        setYapePhone(e.target.value.replace(/\D/g, "").slice(0, 9));
                        clearError("yapePhone");
                      }}
                    />
                    {errors.yapePhone && (
                      <p className="chk-error-msg" role="alert">
                        {errors.yapePhone}
                      </p>
                    )}
                  </div>

                  <div className={`chk-field${errors.yapeCode ? " has-error" : ""}`}>
                    <label htmlFor="chk-yape-code">
                      Código de aprobación de prueba <span>*</span>
                    </label>
                    <input
                      id="chk-yape-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="123456"
                      maxLength={6}
                      value={yapeCode}
                      aria-invalid={Boolean(errors.yapeCode)}
                      onChange={(e) => {
                        setYapeCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                        clearError("yapeCode");
                      }}
                    />
                    {errors.yapeCode && (
                      <p className="chk-error-msg" role="alert">
                        {errors.yapeCode}
                      </p>
                    )}
                  </div>
                </div>
              </div>
                )}
              </>
            )}

            <div className="chk-payment-security-note">
              <LockIcon />
              <span>Tus datos de pago no se envían ni se guardan.</span>
            </div>
          </section>

          {/* Card 3: Comprobante */}
          <section className="chk-card chk-section-card" aria-label="Comprobante">
            <h2>Comprobante</h2>

            <div className="chk-receipt-tabs" role="radiogroup" aria-label="Tipo de comprobante">
              <label className={`chk-radio-option${receiptType === "boleta" ? " is-selected" : ""}`}>
                <input
                  type="radio"
                  name="receiptType"
                  checked={receiptType === "boleta"}
                  onChange={() => {
                    setReceiptType("boleta");
                    clearError("ruc");
                    clearError("razonSocial");
                  }}
                />
                <span>Boleta</span>
              </label>

              <label className={`chk-radio-option${receiptType === "factura" ? " is-selected" : ""}`}>
                <input
                  type="radio"
                  name="receiptType"
                  checked={receiptType === "factura"}
                  onChange={() => {
                    setReceiptType("factura");
                    clearError("dni");
                  }}
                />
                <span>Factura</span>
              </label>
            </div>

            {receiptType === "boleta" ? (
              <div className={`chk-field${errors.dni ? " has-error" : ""}`}>
                <label htmlFor="chk-receipt-dni">
                  DNI <span>*</span>
                </label>
                <input
                  id="chk-receipt-dni"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Ingresa tu DNI"
                  maxLength={8}
                  value={dni}
                  aria-invalid={Boolean(errors.dni)}
                  onChange={(e) => {
                    setDni(e.target.value.replace(/\D/g, "").slice(0, 8));
                    clearError("dni");
                  }}
                />
                {errors.dni && (
                  <p className="chk-error-msg" role="alert">
                    {errors.dni}
                  </p>
                )}
              </div>
            ) : (
              <div className="chk-field-grid is-two">
                <div className={`chk-field${errors.ruc ? " has-error" : ""}`}>
                  <label htmlFor="chk-receipt-ruc">
                    RUC <span>*</span>
                  </label>
                  <input
                    id="chk-receipt-ruc"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="11 dígitos"
                    maxLength={11}
                    value={ruc}
                    aria-invalid={Boolean(errors.ruc)}
                    onChange={(e) => {
                      setRuc(e.target.value.replace(/\D/g, "").slice(0, 11));
                      clearError("ruc");
                    }}
                  />
                  {errors.ruc && (
                    <p className="chk-error-msg" role="alert">
                      {errors.ruc}
                    </p>
                  )}
                </div>

                <div className={`chk-field${errors.razonSocial ? " has-error" : ""}`}>
                  <label htmlFor="chk-receipt-razon">
                    Razón social <span>*</span>
                  </label>
                  <input
                    id="chk-receipt-razon"
                    type="text"
                    autoComplete="off"
                    placeholder="Nombre o razón social"
                    value={razonSocial}
                    aria-invalid={Boolean(errors.razonSocial)}
                    onChange={(e) => {
                      setRazonSocial(e.target.value);
                      clearError("razonSocial");
                    }}
                  />
                  {errors.razonSocial && (
                    <p className="chk-error-msg" role="alert">
                      {errors.razonSocial}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Summary */}
        <aside className="chk-card chk-summary-card" aria-label="Resumen de tu pedido">
          <h2>Resumen de tu pedido</h2>

          <CheckoutItemsSummary assetBase={assetBase} cartItems={cartItems} />

          <div className="chk-summary-divider" />

          <div className="chk-summary-rows">
            <div className="chk-summary-row">
              <span>Subtotal</span>
              <strong className="is-accent">{formatSoles(subtotal)}</strong>
            </div>
            <div className="chk-summary-row">
              <span>{shipping.label}</span>
              <strong className="is-accent">{formatSoles(shipping.cost)}</strong>
            </div>
          </div>

          <div className="chk-summary-divider" />

          <div className="chk-summary-total">
            <strong>Total a pagar</strong>
            <strong>{formatSoles(total)}</strong>
          </div>

          <div className={`chk-terms-check${errors.acceptTerms ? " has-error" : ""}`}>
            <label>
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => {
                  setAcceptTerms(e.target.checked);
                  clearError("acceptTerms");
                }}
              />
              <span>
                He leído y acepto los{" "}
                <a
                  href="/ayuda?documento=terminos"
                  onClick={(e) => navigateTo(e, "/ayuda?documento=terminos")}
                >
                  Términos y condiciones
                </a>
                .
              </span>
            </label>
            {errors.acceptTerms && (
              <p className="chk-error-msg" role="alert">
                {errors.acceptTerms}
              </p>
            )}
          </div>

          {errors.submit && (
            <p className="chk-error-msg" role="alert">
              {errors.submit}
            </p>
          )}

          <button type="submit" className="chk-primary-btn" disabled={submittingOrder}>
            <span>
              {submittingOrder
                ? "Confirmando pedido..."
                : paymentMethod === "yape"
                  ? `Confirmar con Yape · ${formatSoles(total)}`
                  : `Pagar ${formatSoles(total)}`}
            </span>
            <span aria-hidden="true">→</span>
          </button>

          <p className="chk-summary-caption">Revisa tus datos antes de realizar el pago.</p>
          <p className="chk-summary-proto-note">
            Pago simulado. Recibirás un correo de demostración sin cobros ni envíos reales.
          </p>
        </aside>
      </form>

      <div className="chk-back-row">
        <button type="button" className="chk-back-link" onClick={onBackToDelivery}>
          <span aria-hidden="true">←</span>
          <span>Volver a entrega</span>
        </button>
      </div>
    </div>
  );
}

/* ==================== STEP 4: CONFIRMACIÓN ==================== */

function ConfirmationStep({
  assetBase,
  order,
  orderEmailStatus,
  onRetryOrderEmail,
  navigateTo,
}: {
  assetBase: string;
  order: ConfirmedOrder;
  orderEmailStatus?: CheckoutOrderEmailStatus | null;
  onRetryOrderEmail?: (orderNumber: string) => Promise<void>;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  const firstName = order.delivery.nombre.trim() || "Cliente";
  const [retryingEmail, setRetryingEmail] = useState(false);

  const handleRetryEmail = async () => {
    if (!onRetryOrderEmail || retryingEmail) return;
    setRetryingEmail(true);
    try {
      await onRetryOrderEmail(order.orderNumber);
    } finally {
      setRetryingEmail(false);
    }
  };

  return (
    <div className="chk-step-wrap chk-confirm-wrap">
      <div className="chk-confirm-hero">
        <span className="chk-confirm-check" aria-hidden="true">
          <CheckIcon />
        </span>
        <h1>¡Tu pedido está confirmado!</h1>
        <p className="chk-confirm-greeting">Gracias por tu compra, {firstName}.</p>
        <p className="chk-confirm-sub">
          {orderEmailStatus?.emailSent
            ? `Enviamos la confirmación de demostración a ${order.delivery.correo}. No se realizará ningún cobro ni envío real.`
            : `Pedido de prueba registrado para ${order.delivery.correo}. No se realizará ningún cobro ni envío real.`}
        </p>

        <div className="chk-confirm-badges">
          <span className="chk-order-badge">Pedido N.º {order.orderNumber}</span>
          <span className="chk-demo-approved-badge">
            <ShieldCheckIcon />
            <span>Pago aprobado · demo</span>
          </span>
        </div>

        {orderEmailStatus && !orderEmailStatus.emailSent && (
          <div className="chk-email-warning-box" role="alert">
            <p>
              {orderEmailStatus.warning ||
                "Tu pedido de prueba quedó registrado, pero no pudimos enviarte el correo de confirmación."}
            </p>
            {onRetryOrderEmail && (
              <button
                type="button"
                className="chk-retry-email-btn"
                disabled={retryingEmail}
                onClick={handleRetryEmail}
              >
                {retryingEmail ? "Reintentando envío..." : "Reintentar envío de correo"}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="chk-confirm-grid">
        <section className="chk-card chk-confirm-summary-card" aria-label="Resumen de tu compra">
          <h2>Resumen de tu compra</h2>

          <div className="chk-mini-items">
            {order.items.map((item) => (
              <div className="chk-mini-item" key={item.productId}>
                <img src={`${assetBase}/${item.image}`} alt={item.name} />
                <div className="chk-mini-item-info">
                  <strong>{item.name}</strong>
                  <span>Cantidad: {item.quantity}</span>
                </div>
                <span className="chk-mini-item-price">{formatSoles(item.lineSubtotal)}</span>
              </div>
            ))}
          </div>

          <div className="chk-summary-divider" />

          <div className="chk-summary-rows">
            <div className="chk-summary-row">
              <span>Subtotal</span>
              <strong className="is-accent">{formatSoles(order.subtotal)}</strong>
            </div>
            <div className="chk-summary-row">
              <span>{order.shipping.label}</span>
              <strong className="is-accent">{formatSoles(order.shipping.cost)}</strong>
            </div>
          </div>

          <div className="chk-summary-divider" />

          <div className="chk-summary-total is-paid">
            <strong>Total pagado</strong>
            <strong>{formatSoles(order.total)}</strong>
          </div>
        </section>

        <div className="chk-confirm-right">
          <section className="chk-card chk-section-card" aria-label="Entrega">
            <h2>Entrega</h2>
            <div className="chk-address-preview">
              <div className="chk-address-row">
                <span className="chk-pin-badge">
                  <PinIcon />
                </span>
                <div>
                  <strong>
                    {order.delivery.nombre} {order.delivery.apellidos}
                  </strong>
                  <p>{formatDeliveryAddress(order.delivery)}</p>
                  {order.delivery.referencia.trim() && (
                    <p className="chk-address-ref">Ref.: {order.delivery.referencia.trim()}</p>
                  )}
                </div>
              </div>

              <div className="chk-shipping-pill">
                <TruckIcon />
                <span>Entrega estimada: {order.shipping.eta}</span>
              </div>
            </div>
          </section>

          <section className="chk-card chk-section-card" aria-label="Pago y comprobante">
            <h2>Pago y comprobante</h2>
            <ul className="chk-confirm-meta-list">
              <li>
                <CardMiniIcon />
                <span>Método de pago: {order.paymentMethodLabel}</span>
              </li>
              <li>
                <CheckCircleMiniIcon />
                <span>Estado: Aprobado</span>
              </li>
              <li>
                <ReceiptIcon />
                <span>Comprobante: {order.receiptLabel}</span>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <div className="chk-next-info-bar">
        <span className="chk-next-info-title">
          <InfoCircleIcon />
          <strong>¿Qué sigue?</strong>
        </span>
        <span className="chk-next-info-sep" aria-hidden="true" />
        <span>Prepararemos tu pedido y te avisaremos cuando esté en camino.</span>
      </div>

      <div className="chk-confirm-actions">
        <a
          href="/"
          className="chk-primary-btn chk-confirm-home-btn"
          onClick={(e) => navigateTo(e, "/")}
        >
          Volver al inicio
        </a>
        <a
          href="/productos#catalogo"
          className="chk-confirm-shop-link"
          onClick={(e) => navigateTo(e, "/productos#catalogo")}
        >
          Seguir comprando
        </a>
      </div>

      <p className="chk-confirm-help">
        ¿Necesitas ayuda?{" "}
        <a href="/ayuda" onClick={(e) => navigateTo(e, "/ayuda")}>
          Contáctanos.
        </a>
      </p>

      <p className="chk-confirm-disclaimer">
        {orderEmailStatus?.emailSent
          ? "Demostración completada. Se envió un correo de confirmación de prueba sin cobros ni envíos reales."
          : "Demostración completada. No se realizó ningún cobro ni envío real."}
      </p>
    </div>
  );
}

/* ==================== MAIN CHECKOUT PAGE SHELL ==================== */

export default function CheckoutPages({
  step,
  assetBase,
  cartItems,
  cartCount,
  favoriteCount,
  delivery,
  confirmedOrder,
  orderEmailStatus = null,
  savedAddresses = [],
  savedPaymentMethods = [],
  onCartOpen,
  onFavoritesOpen,
  onUpdateQuantity,
  onRemoveItem,
  onDeliveryChange,
  onConfirmOrder,
  onRetryOrderEmail,
  navigateTo,
  navigateToPath,
  HeaderComponent,
  FooterComponent,
}: CheckoutPageProps) {
  // Guard direct access to /carrito/entrega or /carrito/pago if cart is empty
  const resolvedStep: CheckoutStep =
    step === "confirmacion" && confirmedOrder
      ? "confirmacion"
      : cartItems.length === 0
        ? "carrito"
        : step;

  return (
    <div className="page chk-page">
      <HeaderComponent
        cartCount={cartCount}
        favoriteCount={favoriteCount}
        onCartOpen={onCartOpen}
        onFavoritesOpen={onFavoritesOpen}
      />

      <main className="chk-main">
        <div className="chk-container">
          <CheckoutBreadcrumb step={resolvedStep} navigateTo={navigateTo} />

          <CheckoutStepper
            step={resolvedStep}
            canNavigateBack={cartItems.length > 0}
            onStepClick={navigateToPath}
          />

          {resolvedStep === "carrito" && (
            <CartStep
              assetBase={assetBase}
              cartItems={cartItems}
              onUpdateQuantity={onUpdateQuantity}
              onRemoveItem={onRemoveItem}
              onOpenProduct={(product) => navigateToPath(`/productos/${product.id}`)}
              onContinue={() => navigateToPath("/carrito/entrega")}
              navigateTo={navigateTo}
            />
          )}

          {resolvedStep === "entrega" && (
            <DeliveryStep
              assetBase={assetBase}
              cartItems={cartItems}
              delivery={delivery}
              savedAddresses={savedAddresses}
              onDeliveryChange={onDeliveryChange}
              onBackToCart={() => navigateToPath("/carrito")}
              onContinueToPay={() => navigateToPath("/carrito/pago")}
              navigateTo={navigateTo}
            />
          )}

          {resolvedStep === "pago" && (
            <PaymentStep
              assetBase={assetBase}
              cartItems={cartItems}
              delivery={delivery}
              savedPaymentMethods={savedPaymentMethods}
              onDeliveryChange={onDeliveryChange}
              onBackToDelivery={() => navigateToPath("/carrito/entrega")}
              onConfirmOrder={async (order) => {
                const res = await onConfirmOrder(order);
                if (res.saved) {
                  navigateToPath("/carrito/confirmacion");
                }
                return res;
              }}
              navigateTo={navigateTo}
            />
          )}

          {resolvedStep === "confirmacion" && confirmedOrder && (
            <ConfirmationStep
              assetBase={assetBase}
              order={confirmedOrder}
              orderEmailStatus={orderEmailStatus}
              onRetryOrderEmail={onRetryOrderEmail}
              navigateTo={navigateTo}
            />
          )}
        </div>
      </main>

      <FooterComponent showNewsletter={false} />
    </div>
  );
}
