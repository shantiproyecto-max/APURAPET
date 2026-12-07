import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

export type NewsletterSource = "footer" | "account-settings" | "other";

export type NewsletterRecord = {
  emailNormalized: string;
  email: string;
  source: NewsletterSource;
  status: "subscribed" | "unsubscribed";
  welcomeEmailSent: boolean;
  lastEmailError?: string;
  createdAt: string;
  updatedAt: string;
};

export type OrientationRecord = {
  trackingCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  reason: string;
  message: string;
  source: string;
  acceptedPrivacyPolicy: boolean;
  emailSent: boolean;
  lastEmailError?: string;
  createdAt: string;
  updatedAt: string;
};

export type DemoOrderItemRecord = {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineSubtotal: number;
};

export type DemoOrderEmailRecord = {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  deliverySummary: string;
  shippingLabel: string;
  shippingEta: string;
  shippingCost: number;
  subtotal: number;
  total: number;
  paymentMethod: "tarjeta" | "yape";
  paymentMethodSafeLabel: string;
  receiptLabel: string;
  items: DemoOrderItemRecord[];
  emailSent: boolean;
  lastEmailError?: string;
  createdAt: string;
  updatedAt: string;
};

type StoreData = {
  newsletter: Record<string, NewsletterRecord>;
  orientations: Record<string, OrientationRecord>;
  orders: Record<string, DemoOrderEmailRecord>;
};

const STORE_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.join(STORE_DIR, "apurapet-store.json");

const EMPTY_STORE: StoreData = {
  newsletter: {},
  orientations: {},
  orders: {},
};

let writeQueue: Promise<unknown> = Promise.resolve();

function normalizeStore(raw: unknown): StoreData {
  if (!raw || typeof raw !== "object") {
    return { newsletter: {}, orientations: {}, orders: {} };
  }
  const obj = raw as Partial<StoreData>;
  return {
    newsletter: obj.newsletter && typeof obj.newsletter === "object" ? obj.newsletter : {},
    orientations: obj.orientations && typeof obj.orientations === "object" ? obj.orientations : {},
    orders: obj.orders && typeof obj.orders === "object" ? obj.orders : {},
  };
}

async function readStoreUnlocked(): Promise<StoreData> {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { newsletter: {}, orientations: {}, orders: {} };
    }
    const raw = await fsp.readFile(STORE_PATH, "utf8");
    return normalizeStore(JSON.parse(raw));
  } catch (err) {
    console.error("[ApuraPet Store] Failed reading store, falling back to empty:", err);
    return { newsletter: {}, orientations: {}, orders: {} };
  }
}

async function writeStoreUnlocked(data: StoreData): Promise<void> {
  await fsp.mkdir(STORE_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.${process.pid}.tmp`;
  await fsp.writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
  await fsp.rename(tempPath, STORE_PATH);
}

function withStoreLock<T>(task: (store: StoreData) => Promise<{ nextStore?: StoreData; result: T }>): Promise<T> {
  const next = writeQueue.then(async () => {
    const current = await readStoreUnlocked();
    const { nextStore, result } = await task(current);
    if (nextStore) {
      await writeStoreUnlocked(nextStore);
    }
    return result;
  });
  writeQueue = next.catch(() => EMPTY_STORE);
  return next;
}

export function normalizeEmailKey(email: string): string {
  return email.trim().toLowerCase();
}

export async function subscribeNewsletterRecord(
  email: string,
  source: NewsletterSource,
): Promise<{
  record: NewsletterRecord;
  alreadySubscribed: boolean;
}> {
  const key = normalizeEmailKey(email);
  return withStoreLock<{
    record: NewsletterRecord;
    alreadySubscribed: boolean;
  }>(async (store) => {
    const now = new Date().toISOString();
    const existing = store.newsletter[key];
    if (existing && existing.status === "subscribed") {
      return { result: { record: existing, alreadySubscribed: true } };
    }

    const record: NewsletterRecord = existing
      ? {
          ...existing,
          email: email.trim(),
          source,
          status: "subscribed",
          updatedAt: now,
        }
      : {
          emailNormalized: key,
          email: email.trim(),
          source,
          status: "subscribed",
          welcomeEmailSent: false,
          createdAt: now,
          updatedAt: now,
        };

    const nextStore: StoreData = {
      ...store,
      newsletter: {
        ...store.newsletter,
        [key]: record,
      },
    };
    return { nextStore, result: { record, alreadySubscribed: false } };
  });
}

export async function updateNewsletterEmailStatus(
  email: string,
  sent: boolean,
  errorMessage?: string,
): Promise<NewsletterRecord | null> {
  const key = normalizeEmailKey(email);
  return withStoreLock(async (store) => {
    const existing = store.newsletter[key];
    if (!existing) return { result: null };
    const updated: NewsletterRecord = {
      ...existing,
      welcomeEmailSent: sent || existing.welcomeEmailSent,
      lastEmailError: sent ? undefined : errorMessage,
      updatedAt: new Date().toISOString(),
    };
    return {
      nextStore: {
        ...store,
        newsletter: { ...store.newsletter, [key]: updated },
      },
      result: updated,
    };
  });
}

export async function unsubscribeNewsletterRecord(email: string): Promise<void> {
  const key = normalizeEmailKey(email);
  await withStoreLock(async (store) => {
    const existing = store.newsletter[key];
    if (!existing || existing.status === "unsubscribed") {
      return { result: undefined };
    }
    const updated: NewsletterRecord = {
      ...existing,
      status: "unsubscribed",
      updatedAt: new Date().toISOString(),
    };
    return {
      nextStore: {
        ...store,
        newsletter: { ...store.newsletter, [key]: updated },
      },
      result: undefined,
    };
  });
}

function generateTrackingCode(existingMap: Record<string, OrientationRecord>): string {
  for (let i = 0; i < 12; i += 1) {
    const token = crypto.randomBytes(3).toString("hex").toUpperCase();
    const candidate = `AP-ORI-${token}`;
    if (!existingMap[candidate]) return candidate;
  }
  return `AP-ORI-${Date.now().toString(36).toUpperCase()}`;
}

export async function createOrientationRecord(input: {
  fullName: string;
  email: string;
  phone: string | null;
  reason: string;
  message: string;
  source: string;
  acceptedPrivacyPolicy: boolean;
}): Promise<OrientationRecord> {
  return withStoreLock(async (store) => {
    const now = new Date().toISOString();
    const trackingCode = generateTrackingCode(store.orientations);
    const record: OrientationRecord = {
      trackingCode,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      reason: input.reason,
      message: input.message,
      source: input.source,
      acceptedPrivacyPolicy: input.acceptedPrivacyPolicy,
      emailSent: false,
      createdAt: now,
      updatedAt: now,
    };
    return {
      nextStore: {
        ...store,
        orientations: {
          ...store.orientations,
          [trackingCode]: record,
        },
      },
      result: record,
    };
  });
}

export async function getOrientationRecord(trackingCode: string): Promise<OrientationRecord | null> {
  return withStoreLock(async (store) => ({
    result: store.orientations[trackingCode.trim().toUpperCase()] ?? null,
  }));
}

export async function updateOrientationEmailStatus(
  trackingCode: string,
  sent: boolean,
  errorMessage?: string,
): Promise<OrientationRecord | null> {
  const key = trackingCode.trim().toUpperCase();
  return withStoreLock(async (store) => {
    const existing = store.orientations[key];
    if (!existing) return { result: null };
    const updated: OrientationRecord = {
      ...existing,
      emailSent: sent,
      lastEmailError: sent ? undefined : errorMessage,
      updatedAt: new Date().toISOString(),
    };
    return {
      nextStore: {
        ...store,
        orientations: { ...store.orientations, [key]: updated },
      },
      result: updated,
    };
  });
}

export async function saveDemoOrderRecord(
  input: Omit<DemoOrderEmailRecord, "emailSent" | "lastEmailError" | "createdAt" | "updatedAt">,
): Promise<{ record: DemoOrderEmailRecord; created: boolean }> {
  const key = input.orderNumber.trim().toUpperCase();
  return withStoreLock<{
    record: DemoOrderEmailRecord;
    created: boolean;
  }>(async (store) => {
    const existing = store.orders[key];
    if (existing) {
      return { result: { record: existing, created: false } };
    }
    const now = new Date().toISOString();
    const record: DemoOrderEmailRecord = {
      ...input,
      orderNumber: key,
      emailSent: false,
      createdAt: now,
      updatedAt: now,
    };
    return {
      nextStore: {
        ...store,
        orders: { ...store.orders, [key]: record },
      },
      result: { record, created: true },
    };
  });
}

export async function getDemoOrderRecord(orderNumber: string): Promise<DemoOrderEmailRecord | null> {
  return withStoreLock(async (store) => ({
    result: store.orders[orderNumber.trim().toUpperCase()] ?? null,
  }));
}

export async function updateDemoOrderEmailStatus(
  orderNumber: string,
  sent: boolean,
  errorMessage?: string,
): Promise<DemoOrderEmailRecord | null> {
  const key = orderNumber.trim().toUpperCase();
  return withStoreLock(async (store) => {
    const existing = store.orders[key];
    if (!existing) return { result: null };
    const updated: DemoOrderEmailRecord = {
      ...existing,
      emailSent: sent,
      lastEmailError: sent ? undefined : errorMessage,
      updatedAt: new Date().toISOString(),
    };
    return {
      nextStore: {
        ...store,
        orders: { ...store.orders, [key]: updated },
      },
      result: updated,
    };
  });
}
