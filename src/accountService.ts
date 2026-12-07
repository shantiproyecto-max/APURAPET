import {
  clearStoredCart,
  clearStoredGuestFavorites,
  type ConfirmedOrder,
} from "./checkoutData";
import { catalogProducts } from "./productSheetsData";
import {
  DEFAULT_NOTIFICATION_PREFS,
  isSafePetPhotoUrl,
  isSafeUserAvatarUrl,
  type AddressInput,
  type DemoAuthUser,
  type NotificationPrefs,
  type PaymentMethodInput,
  type PetInput,
  type PetProfile,
  type SavedAddress,
  type SavedOrder,
  type SavedPaymentMethod,
  type StoredCartEntry,
  type UserAccountDoc,
} from "./accountTypes";

const ACCOUNTS_STORAGE_KEY = "apurapet_demo_accounts_v1";
const SESSION_STORAGE_KEY = "apurapet_demo_session_v1";

type PasswordVerifier = {
  algorithm: "SHA-256";
  salt: string;
  hash: string;
};

type StoredAccountRecord = {
  uid: string;
  emailNormalized: string;
  passwordVerifier: PasswordVerifier;
  account: UserAccountDoc;
  pets: PetProfile[];
  addresses: SavedAddress[];
  paymentMethods: SavedPaymentMethod[];
  orders: SavedOrder[];
};

type AccountsStoreMap = Record<string, StoredAccountRecord>;

const storeListeners = new Map<string, Set<() => void>>();

function notifyUidListeners(uid: string): void {
  const listeners = storeListeners.get(uid);
  if (!listeners) return;
  for (const listener of listeners) {
    listener();
  }
}

function createDocId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function isDemoEmailValid(rawEmail: string): boolean {
  const clean = rawEmail.trim();
  return /^[^@\s]+@[^@\s]+$/.test(clean);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function sanitizeFavoriteIds(ids: string[]): string[] {
  const validSet = new Set(catalogProducts.map((p) => p.id));
  const unique: string[] = [];
  for (const id of ids) {
    if (typeof id === "string" && validSet.has(id) && !unique.includes(id)) {
      unique.push(id);
      if (unique.length >= 50) break;
    }
  }
  return unique;
}

function sanitizeCartEntries(entries: StoredCartEntry[]): StoredCartEntry[] {
  const validSet = new Set(catalogProducts.map((p) => p.id));
  const merged = new Map<string, number>();
  for (const entry of entries) {
    if (!entry || typeof entry.id !== "string" || !validSet.has(entry.id)) continue;
    const qty = Number(entry.quantity);
    if (!Number.isFinite(qty) || qty < 1) continue;
    const prev = merged.get(entry.id) ?? 0;
    merged.set(entry.id, Math.min(99, prev + Math.floor(qty)));
  }
  return Array.from(merged.entries()).map(([id, quantity]) => ({ id, quantity }));
}

function mergeCartEntries(
  accountEntries: StoredCartEntry[],
  guestEntries: StoredCartEntry[],
): StoredCartEntry[] {
  const validSet = new Set(catalogProducts.map((p) => p.id));
  const map = new Map<string, number>();
  for (const entry of accountEntries) {
    if (!entry || typeof entry.id !== "string" || !validSet.has(entry.id)) continue;
    const qty = Math.max(1, Math.min(99, Math.floor(Number(entry.quantity) || 1)));
    map.set(entry.id, qty);
  }
  for (const entry of guestEntries) {
    if (!entry || typeof entry.id !== "string" || !validSet.has(entry.id)) continue;
    const qty = Math.max(1, Math.min(99, Math.floor(Number(entry.quantity) || 1)));
    const existing = map.get(entry.id) ?? 0;
    map.set(entry.id, Math.min(99, existing + qty));
  }
  return Array.from(map.entries()).map(([id, quantity]) => ({ id, quantity }));
}

function createRandomSalt(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`;
}

// Pure-JS SHA-256 fallback in case crypto.subtle is unavailable in a non-secure context
function sha256FallbackHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H, (val) => val.toString(16).padStart(8, "0")).join("");
}

async function computeSaltedHash(salt: string, password: string): Promise<string> {
  const payload = `${salt}:${password}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      return sha256FallbackHex(payload);
    }
  }
  return sha256FallbackHex(payload);
}

async function createPasswordVerifier(password: string): Promise<PasswordVerifier> {
  const salt = createRandomSalt();
  const hash = await computeSaltedHash(salt, password);
  return { algorithm: "SHA-256", salt, hash };
}

async function verifyPassword(password: string, verifier: PasswordVerifier): Promise<boolean> {
  if (!verifier || !verifier.salt || !verifier.hash) return false;
  const candidate = await computeSaltedHash(verifier.salt, password);
  if (candidate.length !== verifier.hash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i += 1) {
    diff |= candidate.charCodeAt(i) ^ verifier.hash.charCodeAt(i);
  }
  return diff === 0;
}

function readAccountsMap(): AccountsStoreMap {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as AccountsStoreMap;
  } catch {
    return {};
  }
}

function writeAccountsMap(map: AccountsStoreMap): void {
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    throw new Error("No pudimos guardar tu perfil en el almacenamiento del navegador.");
  }
}

function toDemoAuthUser(record: StoredAccountRecord): DemoAuthUser {
  const fullName = record.account.fullName.trim() || "Usuario ApuraPet";
  const parts = fullName.split(/\s+/);
  const firstName = record.account.firstName?.trim() || parts[0] || "Usuario";
  const lastName = record.account.lastName?.trim() || parts.slice(1).join(" ");
  return {
    uid: record.uid,
    email: record.account.email,
    displayName: fullName,
    firstName,
    lastName,
    emailVerified: true,
    providerData: [{ providerId: "password" }],
  };
}

function readSessionUid(): string | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { uid?: unknown };
    return typeof parsed?.uid === "string" && parsed.uid ? parsed.uid : null;
  } catch {
    return null;
  }
}

function writeSessionUid(uid: string | null): void {
  try {
    if (!uid) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ uid }));
    }
  } catch {
    // Ignore storage errors
  }
}

export function getActiveLocalSessionUser(): DemoAuthUser | null {
  const uid = readSessionUid();
  if (!uid) return null;
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) {
    writeSessionUid(null);
    return null;
  }
  return toDemoAuthUser(record);
}

export async function registerLocalAccount(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  guestCartEntries: StoredCartEntry[];
  guestFavoriteIds: string[];
}): Promise<DemoAuthUser> {
  const cleanFirstName = input.firstName.trim().slice(0, 60);
  const cleanLastName = input.lastName.trim().slice(0, 60);
  const cleanEmail = input.email.trim().slice(0, 180);
  const emailNormalized = normalizeEmail(cleanEmail);

  if (!cleanFirstName) throw new Error("Ingresa tu nombre.");
  if (!cleanLastName) throw new Error("Ingresa tu apellido.");
  if (!isDemoEmailValid(cleanEmail)) {
    throw new Error("Ingresa un correo electrónico válido que contenga @.");
  }
  if (!input.password) {
    throw new Error("Ingresa una contraseña.");
  }

  const map = readAccountsMap();
  const duplicate = Object.values(map).find((rec) => rec.emailNormalized === emailNormalized);
  if (duplicate) {
    throw new Error("Ya existe una cuenta registrada con ese correo electrónico.");
  }

  const uid = createDocId("usr");
  const now = Date.now();
  const fullName = `${cleanFirstName} ${cleanLastName}`.trim();
  const passwordVerifier = await createPasswordVerifier(input.password);

  const initialFavorites = sanitizeFavoriteIds(input.guestFavoriteIds);
  const initialCart = sanitizeCartEntries(input.guestCartEntries);

  const record: StoredAccountRecord = {
    uid,
    emailNormalized,
    passwordVerifier,
    account: {
      uid,
      firstName: cleanFirstName,
      lastName: cleanLastName,
      fullName,
      email: cleanEmail,
      phone: "",
      language: "es-PE",
      notifications: { ...DEFAULT_NOTIFICATION_PREFS },
      favoriteIds: initialFavorites,
      cartItems: initialCart,
      avatarDataUrl: "",
      createdAtMs: now,
      updatedAtMs: now,
    },
    pets: [],
    addresses: [],
    paymentMethods: [],
    orders: [],
  };

  map[uid] = record;
  writeAccountsMap(map);
  writeSessionUid(uid);

  // Guest items were incorporated into the new account once — clear guest storage
  clearStoredCart();
  clearStoredGuestFavorites();

  notifyUidListeners(uid);
  return toDemoAuthUser(record);
}

export async function loginLocalAccount(input: {
  email: string;
  password: string;
  guestCartEntries: StoredCartEntry[];
  guestFavoriteIds: string[];
}): Promise<DemoAuthUser> {
  const cleanEmail = input.email.trim().slice(0, 180);
  const emailNormalized = normalizeEmail(cleanEmail);

  if (!isDemoEmailValid(cleanEmail)) {
    throw new Error("Ingresa un correo electrónico válido que contenga @.");
  }
  if (!input.password) {
    throw new Error("Ingresa tu contraseña.");
  }

  const map = readAccountsMap();
  const record = Object.values(map).find((rec) => rec.emailNormalized === emailNormalized);
  if (!record) {
    throw new Error("Correo o contraseña incorrectos. Verifica tus datos e inténtalo nuevamente.");
  }

  const valid = await verifyPassword(input.password, record.passwordVerifier);
  if (!valid) {
    throw new Error("Correo o contraseña incorrectos. Verifica tus datos e inténtalo nuevamente.");
  }

  // Merge guest cart & guest favorites ONCE into the account, then clear guest storage
  const existingFavs = Array.isArray(record.account.favoriteIds)
    ? sanitizeFavoriteIds(record.account.favoriteIds)
    : [];
  const guestFavs = sanitizeFavoriteIds(input.guestFavoriteIds);
  const mergedFavs = sanitizeFavoriteIds([...existingFavs, ...guestFavs]);

  const existingCart = Array.isArray(record.account.cartItems)
    ? sanitizeCartEntries(record.account.cartItems)
    : [];
  const guestCart = sanitizeCartEntries(input.guestCartEntries);
  const mergedCart =
    guestCart.length > 0 ? mergeCartEntries(existingCart, guestCart) : existingCart;

  const updatedRecord: StoredAccountRecord = {
    ...record,
    account: {
      ...record.account,
      favoriteIds: mergedFavs,
      cartItems: mergedCart,
      updatedAtMs: Date.now(),
    },
  };

  map[record.uid] = updatedRecord;
  writeAccountsMap(map);
  writeSessionUid(record.uid);

  clearStoredCart();
  clearStoredGuestFavorites();

  notifyUidListeners(record.uid);
  return toDemoAuthUser(updatedRecord);
}

export function logoutLocalAccount(): void {
  writeSessionUid(null);
}

export function subscribeUserAccountBundle(
  uid: string,
  callbacks: {
    onAccount: (docData: UserAccountDoc | null) => void;
    onPets: (pets: PetProfile[]) => void;
    onAddresses: (addresses: SavedAddress[]) => void;
    onPaymentMethods: (methods: SavedPaymentMethod[]) => void;
    onOrders: (orders: SavedOrder[]) => void;
    onError: (err: Error) => void;
  },
): () => void {
  const emit = () => {
    try {
      const map = readAccountsMap();
      const record = map[uid];
      if (!record) {
        callbacks.onAccount(null);
        callbacks.onPets([]);
        callbacks.onAddresses([]);
        callbacks.onPaymentMethods([]);
        callbacks.onOrders([]);
        return;
      }

      const rawNotif = (record.account.notifications ?? {}) as Partial<NotificationPrefs>;
      callbacks.onAccount({
        ...record.account,
        uid: record.uid,
        language: "es-PE",
        notifications: {
          promotions: Boolean(rawNotif.promotions ?? false),
          recommendations: Boolean(rawNotif.recommendations ?? true),
          orderStatus: Boolean(rawNotif.orderStatus ?? true),
          careReminders: Boolean(rawNotif.careReminders ?? false),
        },
        favoriteIds: Array.isArray(record.account.favoriteIds)
          ? sanitizeFavoriteIds(record.account.favoriteIds)
          : [],
        cartItems: Array.isArray(record.account.cartItems)
          ? sanitizeCartEntries(record.account.cartItems)
          : [],
        avatarDataUrl:
          typeof record.account.avatarDataUrl === "string" &&
          isSafeUserAvatarUrl(record.account.avatarDataUrl)
            ? record.account.avatarDataUrl
            : "",
      });

      const pets = [...(record.pets || [])].sort((a, b) => b.createdAtMs - a.createdAtMs);
      callbacks.onPets(pets);

      const addresses = [...(record.addresses || [])].sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        return b.createdAtMs - a.createdAtMs;
      });
      callbacks.onAddresses(addresses);

      const paymentMethods = [...(record.paymentMethods || [])].sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        return b.createdAtMs - a.createdAtMs;
      });
      callbacks.onPaymentMethods(paymentMethods);

      const orders = [...(record.orders || [])].sort((a, b) => b.createdAtMs - a.createdAtMs);
      callbacks.onOrders(orders);
    } catch (err) {
      callbacks.onError(err instanceof Error ? err : new Error("Error cargando cuenta local."));
    }
  };

  let set = storeListeners.get(uid);
  if (!set) {
    set = new Set();
    storeListeners.set(uid, set);
  }
  set.add(emit);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === ACCOUNTS_STORAGE_KEY) {
      emit();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  emit();

  return () => {
    const currentSet = storeListeners.get(uid);
    if (currentSet) {
      currentSet.delete(emit);
      if (currentSet.size === 0) storeListeners.delete(uid);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export async function syncUserFavoriteIds(uid: string, favoriteIds: string[]): Promise<void> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) return;
  const cleanIds = sanitizeFavoriteIds(favoriteIds);
  map[uid] = {
    ...record,
    account: {
      ...record.account,
      favoriteIds: cleanIds,
      updatedAtMs: Date.now(),
    },
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
}

export async function syncUserCartItems(uid: string, entries: StoredCartEntry[]): Promise<void> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) return;
  const cleanCart = sanitizeCartEntries(entries);
  map[uid] = {
    ...record,
    account: {
      ...record.account,
      cartItems: cleanCart,
      updatedAtMs: Date.now(),
    },
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
}

export async function updateUserAvatar(uid: string, avatarDataUrl: string): Promise<void> {
  const cleanUrl = avatarDataUrl ? avatarDataUrl.trim() : "";
  if (!isSafeUserAvatarUrl(cleanUrl)) {
    throw new Error("La imagen seleccionada no es válida o supera el tamaño permitido.");
  }
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) {
    throw new Error("No encontramos tu sesión activa. Vuelve a iniciar sesión.");
  }
  map[uid] = {
    ...record,
    account: {
      ...record.account,
      avatarDataUrl: cleanUrl,
      updatedAtMs: Date.now(),
    },
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
}

export async function saveUserSettings(
  user: DemoAuthUser,
  payload: {
    fullName: string;
    email: string;
    phone: string;
    language: "es-PE";
    notifications: NotificationPrefs;
    currentPassword?: string;
    newPassword?: string;
  },
): Promise<{ emailVerificationSent?: boolean; passwordUpdated?: boolean; updatedUser: DemoAuthUser }> {
  const fullName = payload.fullName.trim().slice(0, 100);
  const email = payload.email.trim().slice(0, 180);
  const phone = payload.phone.trim().slice(0, 24);
  if (!fullName) throw new Error("Ingresa tu nombre completo.");
  if (!isDemoEmailValid(email)) {
    throw new Error("Ingresa un correo electrónico válido que contenga @.");
  }

  const map = readAccountsMap();
  const record = map[user.uid];
  if (!record) {
    throw new Error("No encontramos tu sesión local. Vuelve a iniciar sesión.");
  }

  const nextNormalized = normalizeEmail(email);
  const emailTaken = Object.values(map).some(
    (other) => other.uid !== user.uid && other.emailNormalized === nextNormalized,
  );
  if (emailTaken) {
    throw new Error("Ya existe otra cuenta registrada con ese correo electrónico.");
  }

  let nextVerifier = record.passwordVerifier;
  let passwordUpdated = false;
  if (payload.newPassword && payload.newPassword.length > 0) {
    if (!payload.currentPassword) {
      throw new Error("Ingresa tu contraseña actual para confirmar el cambio.");
    }
    const validCurrent = await verifyPassword(payload.currentPassword, record.passwordVerifier);
    if (!validCurrent) {
      throw new Error("La contraseña actual es incorrecta.");
    }
    nextVerifier = await createPasswordVerifier(payload.newPassword);
    passwordUpdated = true;
  }

  const nameParts = fullName.split(/\s+/);
  const firstName = nameParts[0] || fullName;
  const lastName = nameParts.slice(1).join(" ");

  const updatedRecord: StoredAccountRecord = {
    ...record,
    emailNormalized: nextNormalized,
    passwordVerifier: nextVerifier,
    account: {
      ...record.account,
      firstName,
      lastName,
      fullName,
      email,
      phone,
      language: payload.language,
      notifications: {
        promotions: Boolean(payload.notifications.promotions),
        recommendations: Boolean(payload.notifications.recommendations),
        orderStatus: Boolean(payload.notifications.orderStatus),
        careReminders: Boolean(payload.notifications.careReminders),
      },
      updatedAtMs: Date.now(),
    },
  };

  map[user.uid] = updatedRecord;
  writeAccountsMap(map);
  notifyUidListeners(user.uid);

  return {
    emailVerificationSent: false,
    passwordUpdated,
    updatedUser: toDemoAuthUser(updatedRecord),
  };
}

export async function savePetProfile(
  uid: string,
  input: PetInput,
  existingId?: string,
): Promise<string> {
  const name = input.name.trim().slice(0, 60);
  const breed = input.breed.trim().slice(0, 60);
  const age = input.age.trim().slice(0, 40);
  const weight = input.weight.trim().slice(0, 30);
  const photoDataUrl = isSafePetPhotoUrl(input.photoDataUrl) ? input.photoDataUrl : "";

  if (!name) throw new Error("Ingresa el nombre de tu mascota.");
  if (!age) throw new Error("Indica la edad de tu mascota.");

  const map = readAccountsMap();
  const record = map[uid];
  if (!record) throw new Error("Sesión no encontrada.");

  const petId = existingId || createDocId("pet");
  const now = Date.now();
  const existingPet = existingId ? record.pets.find((p) => p.id === existingId) : undefined;

  const nextPet: PetProfile = {
    id: petId,
    ownerId: uid,
    name,
    species: input.species,
    breed,
    age,
    weight,
    photoDataUrl,
    createdAtMs: existingPet?.createdAtMs ?? now,
    updatedAtMs: now,
  };

  const nextPets = existingId
    ? record.pets.map((p) => (p.id === petId ? nextPet : p))
    : [nextPet, ...record.pets];

  map[uid] = { ...record, pets: nextPets };
  writeAccountsMap(map);
  notifyUidListeners(uid);
  return petId;
}

export async function deletePetProfile(uid: string, petId: string): Promise<void> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) return;
  map[uid] = {
    ...record,
    pets: record.pets.filter((p) => p.id !== petId),
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
}

export async function saveUserAddress(
  uid: string,
  input: AddressInput,
  existingAddresses: SavedAddress[],
  existingId?: string,
): Promise<string> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) throw new Error("Sesión no encontrada.");

  const addressId = existingId || createDocId("addr");
  const isDefault = existingAddresses.length === 0 ? true : Boolean(input.isDefault);
  const now = Date.now();

  const existingAddr = existingId ? record.addresses.find((a) => a.id === existingId) : undefined;
  const nextAddress: SavedAddress = {
    id: addressId,
    ownerId: uid,
    label: input.label.trim().slice(0, 40) || "Casa",
    nombre: input.nombre.trim().slice(0, 80),
    apellidos: input.apellidos.trim().slice(0, 80),
    correo: input.correo.trim().slice(0, 180),
    celular: input.celular.trim().slice(0, 20),
    departamento: input.departamento.trim().slice(0, 60),
    provincia: input.provincia.trim().slice(0, 60),
    distrito: input.distrito.trim().slice(0, 60),
    direccion: input.direccion.trim().slice(0, 180),
    interior: input.interior.trim().slice(0, 80),
    referencia: input.referencia.trim().slice(0, 160),
    isDefault,
    createdAtMs: existingAddr?.createdAtMs ?? now,
    updatedAtMs: now,
  };

  let nextAddresses = existingId
    ? record.addresses.map((a) => (a.id === addressId ? nextAddress : a))
    : [nextAddress, ...record.addresses];

  if (isDefault) {
    nextAddresses = nextAddresses.map((a) => ({
      ...a,
      isDefault: a.id === addressId,
    }));
  }

  map[uid] = { ...record, addresses: nextAddresses };
  writeAccountsMap(map);
  notifyUidListeners(uid);
  return addressId;
}

export async function setDefaultUserAddress(
  uid: string,
  addressId: string,
  _existingAddresses: SavedAddress[],
): Promise<void> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) return;
  const now = Date.now();
  map[uid] = {
    ...record,
    addresses: record.addresses.map((a) => ({
      ...a,
      isDefault: a.id === addressId,
      updatedAtMs: a.id === addressId ? now : a.updatedAtMs,
    })),
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) return;
  map[uid] = {
    ...record,
    addresses: record.addresses.filter((a) => a.id !== addressId),
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
}

export async function saveDemoPaymentMethod(
  uid: string,
  input: PaymentMethodInput,
  existingMethods: SavedPaymentMethod[],
  existingId?: string,
): Promise<string> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) throw new Error("Sesión no encontrada.");

  const methodId = existingId || createDocId("pm");
  const isDefault = existingMethods.length === 0 ? true : Boolean(input.isDefault);
  const now = Date.now();

  const safeLast4 =
    input.kind === "tarjeta" ? input.last4.replace(/\D/g, "").slice(-4) : "";
  const safePhone =
    input.kind === "tarjeta" ? "" : input.phone.replace(/\D/g, "").slice(0, 15);

  const existingMethod = existingId
    ? record.paymentMethods.find((m) => m.id === existingId)
    : undefined;

  const nextMethod: SavedPaymentMethod = {
    id: methodId,
    ownerId: uid,
    kind: input.kind,
    brand: input.brand,
    alias: input.alias.trim().slice(0, 50),
    last4: safeLast4,
    holderName: input.kind === "tarjeta" ? input.holderName.trim().slice(0, 80) : "",
    phone: safePhone,
    isDefault,
    isDemo: true,
    createdAtMs: existingMethod?.createdAtMs ?? now,
    updatedAtMs: now,
  };

  let nextMethods = existingId
    ? record.paymentMethods.map((m) => (m.id === methodId ? nextMethod : m))
    : [nextMethod, ...record.paymentMethods];

  if (isDefault) {
    nextMethods = nextMethods.map((m) => ({
      ...m,
      isDefault: m.id === methodId,
    }));
  }

  map[uid] = { ...record, paymentMethods: nextMethods };
  writeAccountsMap(map);
  notifyUidListeners(uid);
  return methodId;
}

export async function setDefaultDemoPaymentMethod(
  uid: string,
  methodId: string,
  _existingMethods: SavedPaymentMethod[],
): Promise<void> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) return;
  const now = Date.now();
  map[uid] = {
    ...record,
    paymentMethods: record.paymentMethods.map((m) => ({
      ...m,
      isDefault: m.id === methodId,
      updatedAtMs: m.id === methodId ? now : m.updatedAtMs,
    })),
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
}

export async function deleteDemoPaymentMethod(uid: string, methodId: string): Promise<void> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) return;
  map[uid] = {
    ...record,
    paymentMethods: record.paymentMethods.filter((m) => m.id !== methodId),
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
}

export async function recordDemoOrder(uid: string, order: ConfirmedOrder): Promise<string> {
  const map = readAccountsMap();
  const record = map[uid];
  if (!record) return "";

  const orderId = createDocId("ord");
  const now = Date.now();
  const savedOrder: SavedOrder = {
    id: orderId,
    ownerId: uid,
    orderNumber: order.orderNumber.slice(0, 32),
    status: "en_preparacion",
    isDemo: true,
    subtotal: Number(order.subtotal),
    shippingCost: Number(order.shipping.cost),
    shippingLabel: order.shipping.label.slice(0, 80),
    shippingEta: order.shipping.eta.slice(0, 80),
    total: Number(order.total),
    paymentMethod: order.paymentMethod,
    paymentMethodLabel: order.paymentMethodLabel.slice(0, 80),
    receiptType: order.receiptType,
    receiptLabel: order.receiptLabel.slice(0, 40),
    delivery: {
      nombre: order.delivery.nombre.trim().slice(0, 80),
      apellidos: order.delivery.apellidos.trim().slice(0, 80),
      correo: order.delivery.correo.trim().slice(0, 180),
      celular: order.delivery.celular.trim().slice(0, 20),
      departamento: order.delivery.departamento.trim().slice(0, 60),
      provincia: order.delivery.provincia.trim().slice(0, 60),
      distrito: order.delivery.distrito.trim().slice(0, 60),
      direccion: order.delivery.direccion.trim().slice(0, 180),
      interior: order.delivery.interior.trim().slice(0, 80),
      referencia: order.delivery.referencia.trim().slice(0, 160),
    },
    items: order.items.slice(0, 30).map((it) => ({
      productId: it.productId,
      name: it.name,
      image: it.image,
      unitPrice: Number(it.unitPrice),
      quantity: Number(it.quantity),
      lineSubtotal: Number(it.lineSubtotal),
    })),
    createdAtMs: now,
    updatedAtMs: now,
  };

  map[uid] = {
    ...record,
    account: {
      ...record.account,
      cartItems: [],
      updatedAtMs: now,
    },
    orders: [savedOrder, ...record.orders],
  };
  writeAccountsMap(map);
  notifyUidListeners(uid);
  return orderId;
}

export async function deleteAllUserAccountData(user: DemoAuthUser): Promise<void> {
  const map = readAccountsMap();
  delete map[user.uid];
  writeAccountsMap(map);
  writeSessionUid(null);
  notifyUidListeners(user.uid);
}
