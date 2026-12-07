import { catalogProducts, productSheetsById, type CatalogProduct } from "./productSheetsData";

export type CartItem = {
  product: CatalogProduct;
  quantity: number;
};

export type DeliveryFormData = {
  nombre: string;
  apellidos: string;
  correo: string;
  celular: string;
  departamento: string;
  provincia: string;
  distrito: string;
  direccion: string;
  interior: string;
  referencia: string;
};

export type DeliveryFormErrors = Partial<Record<keyof DeliveryFormData, string>>;

export type PaymentMethod = "tarjeta" | "yape";
export type ReceiptType = "boleta" | "factura";

export type ShippingOption = {
  label: string;
  eta: string;
  cost: number;
};

export type ConfirmedOrderItem = {
  productId: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  lineSubtotal: number;
};

export type ConfirmedOrder = {
  orderNumber: string;
  createdAt: string;
  items: ConfirmedOrderItem[];
  delivery: DeliveryFormData;
  shipping: ShippingOption;
  subtotal: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  receiptType: ReceiptType;
  receiptLabel: string;
};

export const EMPTY_DELIVERY_FORM: DeliveryFormData = {
  nombre: "",
  apellidos: "",
  correo: "",
  celular: "",
  departamento: "",
  provincia: "",
  distrito: "",
  direccion: "",
  interior: "",
  referencia: "",
};

type DistrictShippingRule = {
  districts: string[];
  shipping: ShippingOption;
};

const PERU_UBIGEO: Record<string, Record<string, DistrictShippingRule>> = {
  Lima: {
    Lima: {
      shipping: {
        label: "Envío estándar",
        eta: "2 a 4 días hábiles",
        cost: 10,
      },
      districts: [
        "Ate",
        "Barranco",
        "Breña",
        "Chorrillos",
        "Comas",
        "Jesús María",
        "La Molina",
        "La Victoria",
        "Lima Cercado",
        "Lince",
        "Los Olivos",
        "Magdalena del Mar",
        "Miraflores",
        "Pueblo Libre",
        "Rímac",
        "San Borja",
        "San Isidro",
        "San Juan de Lurigancho",
        "San Juan de Miraflores",
        "San Luis",
        "San Martín de Porres",
        "San Miguel",
        "Santiago de Surco",
        "Surquillo",
      ],
    },
    Cañete: {
      shipping: {
        label: "Envío a provincia",
        eta: "3 a 5 días hábiles",
        cost: 15,
      },
      districts: ["Asia", "Imperial", "Mala", "San Vicente de Cañete"],
    },
    Huaral: {
      shipping: {
        label: "Envío a provincia",
        eta: "3 a 5 días hábiles",
        cost: 15,
      },
      districts: ["Chancay", "Huaral"],
    },
  },
  Callao: {
    Callao: {
      shipping: {
        label: "Envío estándar",
        eta: "2 a 4 días hábiles",
        cost: 12,
      },
      districts: [
        "Bellavista",
        "Callao",
        "Carmen de la Legua Reynoso",
        "La Perla",
        "La Punta",
        "Mi Perú",
        "Ventanilla",
      ],
    },
  },
  Arequipa: {
    Arequipa: {
      shipping: {
        label: "Envío interprovincial",
        eta: "3 a 6 días hábiles",
        cost: 18,
      },
      districts: [
        "Arequipa",
        "Cayma",
        "Cerro Colorado",
        "José Luis Bustamante y Rivero",
        "Miraflores",
        "Paucarpata",
        "Yanahuara",
      ],
    },
  },
};

export const DEPARTAMENTOS = Object.keys(PERU_UBIGEO);

export function getProvincias(departamento: string): string[] {
  if (!departamento || !PERU_UBIGEO[departamento]) return [];
  return Object.keys(PERU_UBIGEO[departamento]);
}

export function getDistritos(departamento: string, provincia: string): string[] {
  if (!departamento || !provincia) return [];
  return PERU_UBIGEO[departamento]?.[provincia]?.districts ?? [];
}

export function getShippingForLocation(
  departamento: string,
  provincia: string,
  distrito: string,
): ShippingOption | null {
  if (!departamento || !provincia || !distrito) return null;
  const rule = PERU_UBIGEO[departamento]?.[provincia];
  if (!rule || !rule.districts.includes(distrito)) return null;
  return rule.shipping;
}

export function parsePriceSoles(price: string): number {
  const numeric = Number.parseFloat(price.replace(/[^0-9.]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
}

export function formatSoles(amount: number): string {
  return `S/ ${amount.toFixed(2)}`;
}

export function getProductCategoryLabel(product: CatalogProduct): string {
  const sheet = productSheetsById[product.id];
  if (sheet?.categoryBadge) return sheet.categoryBadge;
  return product.tags[0] ?? "Cuidado ApuraPet";
}

export function formatDeliveryAddress(delivery: DeliveryFormData): string {
  const street = [delivery.direccion.trim(), delivery.interior.trim()]
    .filter(Boolean)
    .join(", ");
  const location = [
    delivery.distrito.trim(),
    delivery.provincia.trim(),
    delivery.departamento.trim(),
  ]
    .filter(Boolean)
    .join(", ");
  const base = [street, location].filter(Boolean).join(", ");
  return base ? `${base}.` : "";
}

export function validateDeliveryForm(values: DeliveryFormData): DeliveryFormErrors {
  const errors: DeliveryFormErrors = {};
  const nombre = values.nombre.trim();
  const apellidos = values.apellidos.trim();
  const correo = values.correo.trim();
  const celularDigits = values.celular.replace(/\D/g, "");
  const direccion = values.direccion.trim();

  if (!nombre) {
    errors.nombre = "Ingresa tu nombre.";
  } else if (nombre.length < 2) {
    errors.nombre = "El nombre debe tener al menos 2 caracteres.";
  }

  if (!apellidos) {
    errors.apellidos = "Ingresa tus apellidos.";
  } else if (apellidos.length < 2) {
    errors.apellidos = "Los apellidos deben tener al menos 2 caracteres.";
  }

  if (!correo) {
    errors.correo = "Ingresa tu correo electrónico.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
    errors.correo = "Ingresa un correo electrónico válido (ej. nombre@correo.com).";
  }

  if (!celularDigits) {
    errors.celular = "Ingresa tu número de celular.";
  } else if (celularDigits.length !== 9) {
    errors.celular = "El celular debe tener 9 dígitos.";
  }

  if (!values.departamento) {
    errors.departamento = "Selecciona un departamento.";
  }
  if (!values.provincia) {
    errors.provincia = "Selecciona una provincia.";
  }
  if (!values.distrito) {
    errors.distrito = "Selecciona un distrito.";
  }

  if (!direccion) {
    errors.direccion = "Ingresa la dirección de entrega.";
  } else if (direccion.length < 5) {
    errors.direccion = "Escribe una dirección más detallada.";
  }

  return errors;
}

export function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatCardExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function generateDemoOrderNumber(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `AP-${num}`;
}

export const CART_STORAGE_KEY = "apurapet_cart_v1";
export const GUEST_FAVORITES_STORAGE_KEY = "apurapet_guest_favorites_v1";
export const DELIVERY_STORAGE_KEY = "apurapet_checkout_delivery_v1";

export function loadStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const hydrated: CartItem[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry.id !== "string") continue;
      const product = catalogProducts.find((item) => item.id === entry.id);
      const quantity = Number(entry.quantity);
      if (product && Number.isFinite(quantity) && quantity >= 1) {
        hydrated.push({ product, quantity: Math.min(99, Math.floor(quantity)) });
      }
    }
    return hydrated;
  } catch {
    return [];
  }
}

export function saveStoredCart(items: CartItem[]): void {
  try {
    const compact = items.map((item) => ({
      id: item.product.id,
      quantity: item.quantity,
    }));
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function clearStoredCart(): void {
  try {
    window.localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function loadStoredGuestFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(GUEST_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validSet = new Set(catalogProducts.map((p) => p.id));
    const unique: string[] = [];
    for (const entry of parsed) {
      if (typeof entry === "string" && validSet.has(entry) && !unique.includes(entry)) {
        unique.push(entry);
      }
    }
    return unique;
  } catch {
    return [];
  }
}

export function saveStoredGuestFavorites(ids: string[]): void {
  try {
    const validSet = new Set(catalogProducts.map((p) => p.id));
    const clean = ids.filter((id, idx) => validSet.has(id) && ids.indexOf(id) === idx);
    window.localStorage.setItem(GUEST_FAVORITES_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage failures
  }
}

export function clearStoredGuestFavorites(): void {
  try {
    window.localStorage.removeItem(GUEST_FAVORITES_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function loadStoredDelivery(): DeliveryFormData {
  try {
    const raw = window.sessionStorage.getItem(DELIVERY_STORAGE_KEY);
    if (!raw) return EMPTY_DELIVERY_FORM;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return EMPTY_DELIVERY_FORM;
    return {
      nombre: typeof parsed.nombre === "string" ? parsed.nombre : "",
      apellidos: typeof parsed.apellidos === "string" ? parsed.apellidos : "",
      correo: typeof parsed.correo === "string" ? parsed.correo : "",
      celular: typeof parsed.celular === "string" ? parsed.celular : "",
      departamento: typeof parsed.departamento === "string" ? parsed.departamento : "",
      provincia: typeof parsed.provincia === "string" ? parsed.provincia : "",
      distrito: typeof parsed.distrito === "string" ? parsed.distrito : "",
      direccion: typeof parsed.direccion === "string" ? parsed.direccion : "",
      interior: typeof parsed.interior === "string" ? parsed.interior : "",
      referencia: typeof parsed.referencia === "string" ? parsed.referencia : "",
    };
  } catch {
    return EMPTY_DELIVERY_FORM;
  }
}

export function saveStoredDelivery(data: DeliveryFormData): void {
  try {
    window.sessionStorage.setItem(DELIVERY_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage failures
  }
}
