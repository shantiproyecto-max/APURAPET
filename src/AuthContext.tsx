import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react";
import {
  getActiveLocalSessionUser,
  loginLocalAccount,
  logoutLocalAccount,
  registerLocalAccount,
  subscribeUserAccountBundle,
  syncUserCartItems,
  syncUserFavoriteIds,
} from "./accountService";
import {
  loadStoredCart,
  loadStoredGuestFavorites,
} from "./checkoutData";
import type {
  DemoAuthUser,
  PetProfile,
  SavedAddress,
  SavedOrder,
  SavedPaymentMethod,
  StoredCartEntry,
  UserAccountDoc,
} from "./accountTypes";

type AccountContextValue = {
  user: DemoAuthUser | null;
  emailVerified: boolean;
  authReady: boolean;
  dataLoaded: boolean;
  account: UserAccountDoc | null;
  pets: PetProfile[];
  addresses: SavedAddress[];
  paymentMethods: SavedPaymentMethod[];
  orders: SavedOrder[];
  pendingVerificationEmail: string | null;
  registerWithEmail: (
    firstName: string,
    lastName: string,
    email: string,
    password: string,
  ) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  syncFavoritesToAccount: (nextFavoriteIds: string[]) => Promise<void>;
  syncCartToAccount: (nextCartEntries: StoredCartEntry[]) => Promise<void>;
  refreshSessionUser: () => void;
  displayName: string;
  firstName: string;
};

const AccountContext = createContext<AccountContextValue | null>(null);

export class AccountErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || "Error inesperado en tu cuenta." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("AccountErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="acc-error-boundary" role="alert">
          <h2>Algo salió mal al cargar tu cuenta</h2>
          <p>
            Por favor recarga la página o intenta iniciar sesión nuevamente para recuperar tus datos.
          </p>
          <button
            type="button"
            className="acc-primary-btn"
            onClick={() => window.location.reload()}
          >
            Recargar página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AccountProvider({
  children,
  onSignedOutReset,
}: {
  children: ReactNode;
  onSignedOutReset?: () => void;
}) {
  const [user, setUser] = useState<DemoAuthUser | null>(() => getActiveLocalSessionUser());
  const [authReady, setAuthReady] = useState(true);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [account, setAccount] = useState<UserAccountDoc | null>(null);
  const [pets, setPets] = useState<PetProfile[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<SavedPaymentMethod[]>([]);
  const [orders, setOrders] = useState<SavedOrder[]>([]);

  useEffect(() => {
    setAuthReady(true);
    if (!user) {
      setAccount(null);
      setPets([]);
      setAddresses([]);
      setPaymentMethods([]);
      setOrders([]);
      setDataLoaded(true);
      return;
    }

    setDataLoaded(false);
    const unsubBundle = subscribeUserAccountBundle(user.uid, {
      onAccount: (docData) => {
        if (!docData) {
          setUser(null);
          setAccount(null);
          setPets([]);
          setAddresses([]);
          setPaymentMethods([]);
          setOrders([]);
          setDataLoaded(true);
          onSignedOutReset?.();
          return;
        }
        setAccount(docData);
        setDataLoaded(true);
      },
      onPets: setPets,
      onAddresses: setAddresses,
      onPaymentMethods: setPaymentMethods,
      onOrders: setOrders,
      onError: (err) => {
        console.error("Local account subscription error:", err);
        setDataLoaded(true);
      },
    });

    return () => {
      unsubBundle();
    };
  }, [user?.uid, onSignedOutReset]);

  const registerWithEmail = useCallback(
    async (firstName: string, lastName: string, email: string, password: string) => {
      const guestCartEntries: StoredCartEntry[] = loadStoredCart().map((item) => ({
        id: item.product.id,
        quantity: item.quantity,
      }));
      const guestFavoriteIds = loadStoredGuestFavorites();

      const nextUser = await registerLocalAccount({
        firstName,
        lastName,
        email,
        password,
        guestCartEntries,
        guestFavoriteIds,
      });
      setUser(nextUser);
    },
    [],
  );

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const guestCartEntries: StoredCartEntry[] = loadStoredCart().map((item) => ({
      id: item.product.id,
      quantity: item.quantity,
    }));
    const guestFavoriteIds = loadStoredGuestFavorites();

    const nextUser = await loginLocalAccount({
      email,
      password,
      guestCartEntries,
      guestFavoriteIds,
    });
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    logoutLocalAccount();
    setUser(null);
    setAccount(null);
    setPets([]);
    setAddresses([]);
    setPaymentMethods([]);
    setOrders([]);
    setDataLoaded(true);
    onSignedOutReset?.();
  }, [onSignedOutReset]);

  const syncFavoritesToAccount = useCallback(
    async (nextFavoriteIds: string[]) => {
      if (!user) return;
      await syncUserFavoriteIds(user.uid, nextFavoriteIds);
    },
    [user],
  );

  const syncCartToAccount = useCallback(
    async (nextCartEntries: StoredCartEntry[]) => {
      if (!user) return;
      await syncUserCartItems(user.uid, nextCartEntries);
    },
    [user],
  );

  const refreshSessionUser = useCallback(() => {
    setUser(getActiveLocalSessionUser());
  }, []);

  const displayName =
    account?.fullName?.trim() ||
    user?.displayName?.trim() ||
    user?.email?.split("@")[0] ||
    "Usuario";
  const firstName =
    account?.firstName?.trim() ||
    user?.firstName?.trim() ||
    displayName.split(/\s+/)[0] ||
    "Usuario";

  return (
    <AccountContext.Provider
      value={{
        user,
        emailVerified: true,
        authReady,
        dataLoaded,
        account,
        pets,
        addresses,
        paymentMethods,
        orders,
        pendingVerificationEmail: null,
        registerWithEmail,
        loginWithEmail,
        logout,
        syncFavoritesToAccount,
        syncCartToAccount,
        refreshSessionUser,
        displayName,
        firstName,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error("useAccount must be used within AccountProvider");
  }
  return ctx;
}
