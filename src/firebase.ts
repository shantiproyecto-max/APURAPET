import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, OAuthProvider } from "firebase/auth";
import { doc, getDocFromServer, getFirestore } from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const appleProvider = new OAuthProvider("apple.com");
appleProvider.addScope("email");
appleProvider.addScope("name");

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionChecked = false;

export async function testFirestoreConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

export async function checkAppleProviderConfigured(): Promise<boolean> {
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerId: "apple.com",
          continueUri: typeof window !== "undefined" ? window.location.origin : "http://localhost:3000",
        }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

export function translateFirebaseAuthError(error: unknown): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const message = error instanceof Error ? error.message : String(error);

  switch (code) {
    case "auth/email-already-in-use":
      return "Ya existe una cuenta registrada con ese correo electrónico.";
    case "auth/invalid-email":
      return "Ingresa un correo electrónico válido.";
    case "auth/weak-password":
      return "La contraseña debe tener al menos 6 caracteres.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Correo o contraseña incorrectos. Verifica tus datos e inténtalo nuevamente.";
    case "auth/user-disabled":
      return "Esta cuenta ha sido deshabilitada temporalmente.";
    case "auth/too-many-requests":
      return "Demasiados intentos seguidos. Espera un momento antes de volver a intentarlo.";
    case "auth/network-request-failed":
      return "Sin conexión con el servicio de autenticación. Revisa tu internet.";
    case "auth/popup-closed-by-user":
      return "Se cerró la ventana antes de completar el inicio de sesión.";
    case "auth/popup-blocked":
      return "El navegador bloqueó la ventana emergente. Permite ventanas emergentes para continuar.";
    case "auth/account-exists-with-different-credential":
      return "Ya existe una cuenta con ese correo usando otro método de acceso.";
    case "auth/requires-recent-login":
      return "Por seguridad, cierra sesión e inicia sesión nuevamente para completar este cambio.";
    case "auth/operation-not-allowed":
      return "Este método de acceso aún no está habilitado en Firebase Authentication. Actívalo en Firebase Console o continúa con Google.";
    default:
      if (message.includes("MISSING_OR_INVALID_NONCE") || message.includes("operation-not-allowed")) {
        return "Este método de acceso requiere configuración adicional en Firebase Authentication.";
      }
      return "No se pudo completar la operación. Verifica tus datos e inténtalo otra vez.";
  }
}
