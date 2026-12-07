import type { DeliveryFormData, PaymentMethod, ReceiptType } from "./checkoutData";

export type NotificationPrefs = {
  promotions: boolean;
  recommendations: boolean;
  orderStatus: boolean;
  careReminders: boolean;
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  promotions: false,
  recommendations: true,
  orderStatus: true,
  careReminders: false,
};

export type StoredCartEntry = {
  id: string;
  quantity: number;
};

export type DemoAuthUser = {
  uid: string;
  email: string;
  displayName: string;
  firstName: string;
  lastName: string;
  emailVerified: true;
  providerData: Array<{ providerId: "password" }>;
};

export type UserAccountDoc = {
  uid: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  email: string;
  phone: string;
  language: "es-PE";
  notifications: NotificationPrefs;
  favoriteIds: string[];
  cartItems?: StoredCartEntry[];
  avatarDataUrl?: string;
  createdAtMs: number;
  updatedAtMs: number;
};

export type PetSpecies = "Perro" | "Gato" | "Otro";

export type PetProfile = {
  id: string;
  ownerId: string;
  name: string;
  species: PetSpecies;
  breed: string;
  age: string;
  weight: string;
  photoDataUrl: string;
  createdAtMs: number;
  updatedAtMs: number;
};

export type PetInput = {
  name: string;
  species: PetSpecies;
  breed: string;
  age: string;
  weight: string;
  photoDataUrl: string;
};

export type SavedAddress = DeliveryFormData & {
  id: string;
  ownerId: string;
  label: string;
  isDefault: boolean;
  createdAtMs: number;
  updatedAtMs: number;
};

export type AddressInput = DeliveryFormData & {
  label: string;
  isDefault: boolean;
};

export type SavedPaymentKind = "tarjeta" | "yape" | "plin";
export type SavedPaymentBrand = "Visa" | "Mastercard" | "Amex" | "Yape" | "Plin";

export type SavedPaymentMethod = {
  id: string;
  ownerId: string;
  kind: SavedPaymentKind;
  brand: SavedPaymentBrand;
  alias: string;
  last4: string;
  holderName: string;
  phone: string;
  isDefault: boolean;
  isDemo: true;
  createdAtMs: number;
  updatedAtMs: number;
};

export type PaymentMethodInput = {
  kind: SavedPaymentKind;
  brand: SavedPaymentBrand;
  alias: string;
  last4: string;
  holderName: string;
  phone: string;
  isDefault: boolean;
};

export type OrderStatus = "en_preparacion" | "en_camino" | "entregado" | "cancelado";

export type SavedOrderItem = {
  productId: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  lineSubtotal: number;
};

export type SavedOrder = {
  id: string;
  ownerId: string;
  orderNumber: string;
  status: OrderStatus;
  isDemo: true;
  subtotal: number;
  shippingCost: number;
  shippingLabel: string;
  shippingEta: string;
  total: number;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  receiptType: ReceiptType;
  receiptLabel: string;
  delivery: DeliveryFormData;
  items: SavedOrderItem[];
  createdAtMs: number;
  updatedAtMs: number;
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; tone: "prep" | "shipping" | "delivered" | "cancelled"; stepIndex: number }
> = {
  en_preparacion: { label: "En preparación", tone: "prep", stepIndex: 1 },
  en_camino: { label: "En camino", tone: "shipping", stepIndex: 2 },
  entregado: { label: "Entregado", tone: "delivered", stepIndex: 3 },
  cancelado: { label: "Cancelado", tone: "cancelled", stepIndex: 0 },
};

export type CareGuideRecommendation = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  href: string;
  species: ("Perro" | "Gato" | "Otro")[];
};

export const CARE_GUIDE_RECOMMENDATIONS: CareGuideRecommendation[] = [
  {
    id: "frecuencia-de-bano",
    title: "Rutina de baño e higiene del pelaje",
    subtitle: "Frecuencia recomendada y cuidados de la piel.",
    image: "blog-7.png",
    href: "/aprende/blogs/frecuencia-de-bano",
    species: ["Perro", "Gato", "Otro"],
  },
  {
    id: "limpieza-oidos-ojos",
    title: "Limpieza segura de ojos y oídos",
    subtitle: "Previene molestias e irritaciones desde casa.",
    image: "blog-9.png",
    href: "/aprende/blogs/limpieza-oidos-ojos",
    species: ["Perro", "Gato"],
  },
  {
    id: "desparasitacion",
    title: "Desparasitación interna y externa",
    subtitle: "Cuándo y cómo proteger su salud.",
    image: "blog-1.png",
    href: "/aprende/blogs/desparasitacion-interna-y-externa",
    species: ["Perro", "Gato"],
  },
  {
    id: "calendario-vacunacion",
    title: "Calendario de vacunación al día",
    subtitle: "Qué vacunas necesita y cuándo reforzarlas.",
    image: "blog-2.png",
    href: "/aprende/blogs/calendario-de-vacunacion",
    species: ["Perro", "Gato"],
  },
  {
    id: "chequeos-generales",
    title: "Chequeos veterinarios preventivos",
    subtitle: "Control de peso, pelaje, dientes y vitalidad.",
    image: "blog-4.png",
    href: "/aprende/blogs/chequeos-generales",
    species: ["Perro", "Gato", "Otro"],
  },
  {
    id: "salud-dental",
    title: "Cuidado dental y aliento saludable",
    subtitle: "Consejos prácticos para cepillado y snacks.",
    image: "blog-8.png",
    href: "/aprende/blogs/salud-dental",
    species: ["Perro", "Gato"],
  },
];

export const PET_PHOTO_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isSafePetPhotoUrl(url: string): boolean {
  if (!url) return true;
  return url.length <= 140000 && PET_PHOTO_REGEX.test(url);
}

export async function compressPetPhotoToDataUrl(file: File): Promise<string> {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Formato no compatible. Sube una foto JPG, PNG o WebP.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("La imagen es demasiado pesada (máximo 10 MB).");
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No pudimos leer esa imagen."));
      el.src = bitmapUrl;
    });

    const maxSize = 320;
    const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("No se pudo procesar la foto en este navegador.");
    }
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.82;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    while (dataUrl.length > 130000 && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }

    if (!isSafePetPhotoUrl(dataUrl)) {
      throw new Error("La foto sigue superando el tamaño permitido. Prueba con otra imagen.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function isSafeUserAvatarUrl(url: string): boolean {
  if (!url) return true;
  return url.length <= 140000 && PET_PHOTO_REGEX.test(url);
}

export async function compressAvatarPhotoToDataUrl(file: File): Promise<string> {
  const nameLower = (file.name || "").toLowerCase();
  const looksLikeImage =
    file.type.startsWith("image/") ||
    /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(nameLower);
  if (!looksLikeImage) {
    throw new Error("Formato no compatible. Elige una imagen JPG, PNG o WebP.");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("La imagen es demasiado pesada (máximo 12 MB).");
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No pudimos abrir esa imagen. Prueba con JPG, PNG o WebP."));
      el.src = bitmapUrl;
    });

    const srcW = img.naturalWidth || img.width || 1;
    const srcH = img.naturalHeight || img.height || 1;
    const side = Math.min(srcW, srcH);
    const sx = Math.max(0, Math.round((srcW - side) / 2));
    const sy = Math.max(0, Math.round((srcH - side) / 2));

    const targetSize = 256;
    const canvas = document.createElement("canvas");
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("No se pudo procesar la foto en este navegador.");
    }
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    let quality = 0.84;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    while (dataUrl.length > 130000 && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }

    if (!isSafeUserAvatarUrl(dataUrl)) {
      throw new Error("La foto sigue superando el tamaño permitido. Prueba con otra imagen.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function formatShortDateEs(ms: number): string {
  try {
    return new Intl.DateTimeFormat("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(ms));
  } catch {
    return "";
  }
}
