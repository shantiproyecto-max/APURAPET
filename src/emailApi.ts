import type { ConfirmedOrder } from "./checkoutData";

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 180) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export type NewsletterSource = "footer" | "account-settings" | "other";

export type NewsletterApiResponse = {
  ok: boolean;
  saved: boolean;
  alreadySubscribed?: boolean;
  emailSent: boolean;
  message: string;
};

export type OrientationPayload = {
  fullName: string;
  email: string;
  phone?: string | null;
  reason?: string;
  message: string;
  source: string;
  acceptedPrivacyPolicy: boolean;
};

export type OrientationApiResponse = {
  ok: boolean;
  saved: boolean;
  trackingCode?: string;
  emailSent: boolean;
  warning?: string;
  message?: string;
};

export type DemoOrderApiResponse = {
  ok: boolean;
  saved: boolean;
  orderNumber?: string;
  emailSent: boolean;
  warning?: string;
  message?: string;
};

async function readJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function subscribeNewsletter(
  email: string,
  source: NewsletterSource,
  explicitOptIn = true,
): Promise<NewsletterApiResponse> {
  try {
    const res = await fetch("/api/newsletter/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        source,
        explicitOptIn,
      }),
    });
    const data = await readJsonSafe<NewsletterApiResponse>(res);
    if (data) return data;
    return {
      ok: res.ok,
      saved: res.ok,
      emailSent: false,
      message: res.ok
        ? "¡Gracias por suscribirte!"
        : "No pudimos completar tu suscripción en este momento. Intenta nuevamente.",
    };
  } catch {
    return {
      ok: false,
      saved: false,
      emailSent: false,
      message: "No pudimos conectar con el servidor. Intenta nuevamente.",
    };
  }
}

export async function unsubscribeNewsletter(email: string): Promise<boolean> {
  try {
    const res = await fetch("/api/newsletter/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function submitOrientation(
  payload: OrientationPayload,
  endpointUrl = "/api/orientation",
): Promise<OrientationApiResponse> {
  try {
    const res = await fetch(endpointUrl || "/api/orientation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        phone: payload.phone?.trim() ? payload.phone.trim() : null,
        reason: payload.reason?.trim() || "Orientación veterinaria ApuraPet",
        message: payload.message.trim(),
        source: payload.source,
        acceptedPrivacyPolicy: payload.acceptedPrivacyPolicy,
      }),
    });
    const data = await readJsonSafe<OrientationApiResponse>(res);
    if (data) return data;
    return {
      ok: false,
      saved: false,
      emailSent: false,
      message: "No pudimos registrar tu consulta en este momento. Intenta nuevamente.",
    };
  } catch {
    return {
      ok: false,
      saved: false,
      emailSent: false,
      message: "No pudimos conectar para registrar tu consulta. Intenta nuevamente.",
    };
  }
}

export async function retryOrientationEmail(
  trackingCode: string,
): Promise<OrientationApiResponse> {
  try {
    const res = await fetch(`/api/orientation/${encodeURIComponent(trackingCode)}/retry-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const data = await readJsonSafe<OrientationApiResponse>(res);
    if (data) return data;
    return {
      ok: false,
      saved: true,
      trackingCode,
      emailSent: false,
      warning: "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
    };
  } catch {
    return {
      ok: false,
      saved: true,
      trackingCode,
      emailSent: false,
      warning: "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
    };
  }
}

export async function submitDemoOrder(order: ConfirmedOrder): Promise<DemoOrderApiResponse> {
  // Strictly strip card details — send only order summary items, quantities, total, and delivery recipient
  const safePayload = {
    orderNumber: order.orderNumber,
    subtotal: order.subtotal,
    total: order.total,
    paymentMethod: order.paymentMethod,
    receiptType: order.receiptType,
    shipping: {
      label: order.shipping.label,
      eta: order.shipping.eta,
      cost: order.shipping.cost,
    },
    delivery: {
      nombre: order.delivery.nombre,
      apellidos: order.delivery.apellidos,
      correo: order.delivery.correo,
      departamento: order.delivery.departamento,
      distrito: order.delivery.distrito,
      direccion: order.delivery.direccion,
    },
    items: order.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineSubtotal: item.lineSubtotal,
    })),
  };

  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(safePayload),
    });
    const data = await readJsonSafe<DemoOrderApiResponse>(res);
    if (data) return data;
    return {
      ok: false,
      saved: false,
      emailSent: false,
      message: "No pudimos registrar el pedido de prueba. Intenta nuevamente.",
    };
  } catch {
    return {
      ok: false,
      saved: false,
      emailSent: false,
      message: "No pudimos conectar con el servidor para completar tu pedido de prueba.",
    };
  }
}

export async function retryDemoOrderEmail(orderNumber: string): Promise<DemoOrderApiResponse> {
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/retry-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const data = await readJsonSafe<DemoOrderApiResponse>(res);
    if (data) return data;
    return {
      ok: false,
      saved: true,
      orderNumber,
      emailSent: false,
      warning:
        "Tu pedido de prueba quedó registrado, pero no pudimos enviarte el correo de confirmación.",
    };
  } catch {
    return {
      ok: false,
      saved: true,
      orderNumber,
      emailSent: false,
      warning:
        "Tu pedido de prueba quedó registrado, pero no pudimos enviarte el correo de confirmación.",
    };
  }
}
