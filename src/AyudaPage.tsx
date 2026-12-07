import {
  type ComponentType,
  type FormEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ProductSummary } from "./nosotrosData";
import {
  type AyudaAction,
  type AyudaCategory,
  type AyudaCategoryId,
  type AyudaDocumentId,
  type SearchResultItem,
  HELP_INTEGRATION_CONFIG,
  MAIN_FAQS,
  getAyudaCategories,
  getStoreDocuments,
  searchAyudaQuestions,
} from "./ayudaData";
import { retryOrientationEmail, submitOrientation } from "./emailApi";

const DEMO_WHATSAPP_NUMBER = "987654321";

type Props = {
  assetBase: string;
  cartCount: number;
  onCartOpen: () => void;
  products: ProductSummary[];
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  scrollPageTop: () => void;
  HeaderComponent: ComponentType<{ cartCount?: number; onCartOpen?: () => void }>;
  FooterComponent: ComponentType<{ showNewsletter?: boolean }>;
};

type ModalEntry =
  | { type: "category"; categoryId: AyudaCategoryId; initialQuestionId?: string }
  | { type: "document"; docId: AyudaDocumentId }
  | { type: "whatsapp" }
  | { type: "orientacion" };

type StackFrame = {
  id: number;
  entry: ModalEntry;
  opener: HTMLElement | null;
};

type OrientationFormValues = {
  fullName: string;
  email: string;
  phone: string;
  reason: string;
  message: string;
  acceptPrivacy: boolean;
};

type OrientationFormErrors = Partial<Record<keyof OrientationFormValues, string>>;

const EMPTY_FORM_VALUES: OrientationFormValues = {
  fullName: "",
  email: "",
  phone: "",
  reason: "",
  message: "",
  acceptPrivacy: false,
};

const ORIENTATION_REASONS = [
  "Duda sobre un producto o modo de uso",
  "Envíos a Lima o provincias del Perú",
  "Compras, carrito y comprobantes",
  "Devolución o producto con inconveniente",
  "Otra consulta de atención",
];

function TitleSparks({
  side = "right",
  tone = "yellow",
}: {
  side?: "left" | "right";
  tone?: "yellow" | "red";
}) {
  const fill = tone === "red" ? "#E2382D" : "#F6B318";
  return (
    <svg
      className={`ayuda-title-sparks is-${side}`}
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
        fill={fill}
      />
      <rect
        x="21"
        y="11"
        width="6"
        height="17"
        rx="3"
        transform="rotate(24 21 11)"
        fill={fill}
      />
      <rect
        x="24"
        y="26"
        width="6"
        height="14"
        rx="3"
        transform="rotate(64 24 26)"
        fill={fill}
      />
    </svg>
  );
}

function PawFooterMark() {
  return (
    <div className="ayuda-modal-paw-mark" aria-hidden="true">
      <svg width="78" height="32" viewBox="0 0 78 32" fill="none">
        <rect
          x="10"
          y="7"
          width="3.6"
          height="10"
          rx="1.8"
          transform="rotate(-58 10 7)"
          fill="#F6B318"
        />
        <rect
          x="7"
          y="16"
          width="3.6"
          height="10"
          rx="1.8"
          transform="rotate(-82 7 16)"
          fill="#F6B318"
        />
        <rect
          x="13"
          y="23"
          width="3.6"
          height="9"
          rx="1.8"
          transform="rotate(-112 13 23)"
          fill="#F6B318"
        />
        <ellipse cx="32" cy="14" rx="2.6" ry="3.3" transform="rotate(-14 32 14)" fill="#0B5C44" />
        <ellipse cx="39" cy="11.5" rx="2.6" ry="3.3" fill="#0B5C44" />
        <ellipse cx="46" cy="14" rx="2.6" ry="3.3" transform="rotate(14 46 14)" fill="#0B5C44" />
        <path
          d="M32.5 22.5C32.5 19.2 35.4 17 39 17C42.6 17 45.5 19.2 45.5 22.5C45.5 24.4 43.9 25.8 41.8 25.4C40.7 25.2 39.9 24.8 39 24.8C38.1 24.8 37.3 25.2 36.2 25.4C34.1 25.8 32.5 24.4 32.5 22.5Z"
          fill="#0B5C44"
        />
        <rect
          x="65"
          y="12"
          width="3.6"
          height="10"
          rx="1.8"
          transform="rotate(58 65 12)"
          fill="#F6B318"
        />
        <rect
          x="68"
          y="19"
          width="3.6"
          height="10"
          rx="1.8"
          transform="rotate(84 68 19)"
          fill="#F6B318"
        />
        <rect
          x="63"
          y="27"
          width="3.6"
          height="9"
          rx="1.8"
          transform="rotate(112 63 27)"
          fill="#F6B318"
        />
      </svg>
    </div>
  );
}

function ModalCornerWaves({
  topColor,
  bottomLeftColor,
  bottomRightColor,
}: {
  topColor: string;
  bottomLeftColor: string;
  bottomRightColor: string;
}) {
  return (
    <>
      <svg className="ayuda-corner-wave is-top-left" viewBox="0 0 180 140" fill="none" aria-hidden="true">
        <path d="M0 0H176C124 20 82 54 44 106C25 130 10 138 0 139V0Z" fill={topColor} />
      </svg>
      <svg className="ayuda-corner-wave is-bottom-left" viewBox="0 0 210 110" fill="none" aria-hidden="true">
        <path d="M0 24C44 8 92 28 134 64C160 86 184 101 208 110H0V24Z" fill={bottomLeftColor} />
      </svg>
      <svg className="ayuda-corner-wave is-bottom-right" viewBox="0 0 220 120" fill="none" aria-hidden="true">
        <path d="M220 14C166 28 130 62 88 94C64 111 36 118 0 120H220V14Z" fill={bottomRightColor} />
      </svg>
    </>
  );
}

function CategoryIcon({ id }: { id: AyudaCategoryId }) {
  if (id === "compras-pagos") {
    return (
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <path
          d="M5 7H9.5L13 22H26.5L30 11.5H11"
          stroke="#0B5C44"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14.5" cy="27.5" r="2.2" fill="#0B5C44" />
        <circle cx="24.5" cy="27.5" r="2.2" fill="#0B5C44" />
      </svg>
    );
  }
  if (id === "envios-devoluciones") {
    return (
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="4" y="10" width="17" height="14" rx="2.5" stroke="#0B5C44" strokeWidth="2.2" />
        <path
          d="M21 14H27.5L31.5 18.5V24H21V14Z"
          stroke="#0B5C44"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="10.5" cy="26.5" r="2.5" fill="#FDFBF4" stroke="#0B5C44" strokeWidth="2.1" />
        <circle cx="26.5" cy="26.5" r="2.5" fill="#FDFBF4" stroke="#0B5C44" strokeWidth="2.1" />
        <path d="M2 15H6M3 19H7" stroke="#0B5C44" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="13" y="4.5" width="10" height="4.5" rx="1.5" stroke="#0B5C44" strokeWidth="2.1" />
      <rect x="10" y="9.5" width="16" height="20.5" rx="4" stroke="#0B5C44" strokeWidth="2.1" />
      <circle cx="15" cy="19.5" r="1.3" fill="#0B5C44" />
      <circle cx="18" cy="17.5" r="1.3" fill="#0B5C44" />
      <circle cx="21" cy="19.5" r="1.3" fill="#0B5C44" />
      <path
        d="M15.4 23.2C15.4 21.8 16.6 21 18 21C19.4 21 20.6 21.8 20.6 23.2C20.6 24.1 19.6 24.6 18 24.4C16.4 24.6 15.4 24.1 15.4 23.2Z"
        fill="#0B5C44"
      />
    </svg>
  );
}

function WhatsAppGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M20 11.7C20 16.2 16.3 19.9 11.8 19.9C10.3 19.9 8.9 19.5 7.7 18.8L4 20L5.2 16.4C4.4 15.1 3.9 13.5 3.9 11.7C3.9 7.2 7.5 3.5 12 3.5C16.5 3.5 20 7.2 20 11.7Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 8.9C9.1 8.5 8.9 8.5 8.7 8.5C8.3 8.5 7.8 9 7.8 9.8C7.8 10.7 8.4 12 9.6 13.3C10.9 14.6 12.1 15.1 13.2 15.1C14 15.1 14.6 14.6 14.8 14.1C14.9 13.7 14.9 13.4 14.7 13.3L13.5 12.7C13.3 12.6 13.1 12.6 12.9 12.8L12.4 13.4C12.2 13.6 11.9 13.6 11.6 13.4C11 13.1 10.4 12.5 10 11.8C9.8 11.5 9.9 11.2 10.1 11L10.6 10.5C10.8 10.3 10.8 10 10.7 9.8L10.1 8.7"
        fill="currentColor"
      />
    </svg>
  );
}

function PrivacySectionGlyph({ index }: { index: number }) {
  const icons = [
    <path key="db" d="M6 8C6 6.3 8.7 5 12 5C15.3 5 18 6.3 18 8M6 8V16C6 17.7 8.7 19 12 19C15.3 19 18 17.7 18 16V8M6 8C6 9.7 8.7 11 12 11C15.3 11 18 9.7 18 8M6 12C6 13.7 8.7 15 12 15C15.3 15 18 13.7 18 12" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" />,
    <g key="target"><circle cx="12" cy="12" r="7" stroke="#0B5C44" strokeWidth="1.8" /><circle cx="12" cy="12" r="3" stroke="#0B5C44" strokeWidth="1.8" /></g>,
    <circle key="cookie" cx="12" cy="12" r="7" stroke="#0B5C44" strokeWidth="1.8" />,
    <g key="share"><circle cx="9.5" cy="9" r="2.8" stroke="#0B5C44" strokeWidth="1.8" /><path d="M5 17.5C5.6 15.2 7.4 14 9.5 14C11.6 14 13.4 15.2 14 17.5" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" /><path d="M15.5 7.5C16.8 7.9 17.7 9 17.7 10.3" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" /></g>,
    <g key="cal"><rect x="5.5" y="6.5" width="13" height="12" rx="2" stroke="#0B5C44" strokeWidth="1.8" /><path d="M8.5 4.5V7.5M15.5 4.5V7.5M5.5 10.5H18.5" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" /></g>,
    <path key="shield" d="M12 4.5L18 7V12.2C18 15.8 15.5 18.6 12 19.6C8.5 18.6 6 15.8 6 12.2V7L12 4.5Z" stroke="#0B5C44" strokeWidth="1.8" strokeLinejoin="round" />,
    <g key="lock"><rect x="6.5" y="10.5" width="11" height="8.5" rx="2" stroke="#0B5C44" strokeWidth="1.8" /><path d="M8.5 10.5V8C8.5 6.1 10.1 4.5 12 4.5C13.9 4.5 15.5 6.1 15.5 8V10.5" stroke="#0B5C44" strokeWidth="1.8" /></g>,
    <g key="users"><circle cx="12" cy="9" r="3" stroke="#0B5C44" strokeWidth="1.8" /><path d="M6.5 18C7.4 15.4 9.4 14.2 12 14.2C14.6 14.2 16.6 15.4 17.5 18" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" /></g>,
    <path key="refresh" d="M17.5 10.5A5.8 5.8 0 0 0 7.2 8.2M6.5 13.5A5.8 5.8 0 0 0 16.8 15.8M17.5 6.5V10.5H13.5M6.5 17.5V13.5H10.5" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
    <g key="mail"><rect x="4.5" y="6.5" width="15" height="11" rx="2" stroke="#0B5C44" strokeWidth="1.8" /><path d="M5.5 8L12 12.8L18.5 8" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" /></g>,
  ];
  return (
    <span className="ayuda-doc-sec-icon" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        {icons[index % icons.length]}
      </svg>
    </span>
  );
}

export default function AyudaPage({
  assetBase,
  cartCount,
  onCartOpen,
  products,
  navigateTo,
  scrollPageTop,
  HeaderComponent,
  FooterComponent,
}: Props) {
  const pageRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const modalPanelRef = useRef<HTMLElement>(null);
  const orientacionScrollRef = useRef<HTMLDivElement>(null);
  const modalIdCounterRef = useRef(0);
  const savedScrollYRef = useRef(0);
  const faqButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const categoryQuestionRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const categories = useMemo(() => getAyudaCategories(products), [products]);
  const storeDocuments = useMemo(() => getStoreDocuments(HELP_INTEGRATION_CONFIG), []);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(MAIN_FAQS[0]?.id ?? null);
  const [modalStack, setModalStack] = useState<StackFrame[]>([]);
  const [expandedCategoryQuestionId, setExpandedCategoryQuestionId] = useState<string | null>(null);

  const [whatsAppCopied, setWhatsAppCopied] = useState(false);
  const [whatsAppDemoNoticeVisible, setWhatsAppDemoNoticeVisible] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const demoTimerRef = useRef<number | null>(null);
  const submitLockRef = useRef(false);

  const [formValues, setFormValues] = useState<OrientationFormValues>(EMPTY_FORM_VALUES);
  const [formErrors, setFormErrors] = useState<OrientationFormErrors>({});
  const [formPhase, setFormPhase] = useState<"form" | "submitting" | "success" | "error">("form");
  const [formErrorDetail, setFormErrorDetail] = useState("");
  const [lastTrackingCode, setLastTrackingCode] = useState<string | null>(null);
  const [lastSubmittedEmail, setLastSubmittedEmail] = useState("");
  const [lastEmailSent, setLastEmailSent] = useState(true);
  const [lastEmailWarning, setLastEmailWarning] = useState("");
  const [retryingEmail, setRetryingEmail] = useState(false);

  const activeFrame = modalStack[modalStack.length - 1] ?? null;
  const searchResults = useMemo(
    () => searchAyudaQuestions(searchQuery, categories, MAIN_FAQS),
    [searchQuery, categories],
  );

  // Page title & initial scroll reset + unmount overflow safety
  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    const prevTitle = document.title;
    document.title = "Ayuda | ApuraPet";
    return () => {
      window.clearTimeout(timer);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (demoTimerRef.current !== null) window.clearTimeout(demoTimerRef.current);
      document.title = prevTitle;
      document.body.style.overflow = "";
    };
  }, [scrollPageTop]);

  // Deep link handler (?categoria=..., ?documento=..., ?panel=..., #preguntas-frecuentes)
  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const categoria = params.get("categoria") as AyudaCategoryId | null;
      const documento = params.get("documento") as AyudaDocumentId | null;
      const panel = params.get("panel");
      const hash = window.location.hash;

      if (categoria && categories.some((item) => item.id === categoria)) {
        const cat = categories.find((item) => item.id === categoria);
        setExpandedCategoryQuestionId(cat?.questions[0]?.id ?? null);
        modalIdCounterRef.current += 1;
        setModalStack([
          {
            id: modalIdCounterRef.current,
            entry: { type: "category", categoryId: categoria, initialQuestionId: cat?.questions[0]?.id },
            opener: null,
          },
        ]);
        return;
      }

      if (documento && storeDocuments.some((doc) => doc.id === documento)) {
        modalIdCounterRef.current += 1;
        setModalStack([
          {
            id: modalIdCounterRef.current,
            entry: { type: "document", docId: documento },
            opener: null,
          },
        ]);
        return;
      }

      if (panel === "whatsapp") {
        setWhatsAppCopied(false);
        setWhatsAppDemoNoticeVisible(false);
        modalIdCounterRef.current += 1;
        setModalStack([{ id: modalIdCounterRef.current, entry: { type: "whatsapp" }, opener: null }]);
        return;
      }

      if (panel === "orientacion") {
        modalIdCounterRef.current += 1;
        setModalStack([
          { id: modalIdCounterRef.current, entry: { type: "orientacion" }, opener: null },
        ]);
        return;
      }

      if (hash === "#preguntas-frecuentes") {
        window.setTimeout(() => {
          const el = document.getElementById("preguntas-frecuentes");
          el?.scrollIntoView({ behavior: "auto", block: "start" });
        }, 50);
      }
    };

    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [categories, storeDocuments]);

  // Scroll reveal animations matching Blogs & Nosotros (.vac-reveal -> .is-in)
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>(".vac-reveal"));
    if (!targets.length) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      targets.forEach((node) => node.classList.add("is-in"));
      return;
    }

    const revealVisibleOrPassed = () => {
      const viewportBottom = window.innerHeight + 100;
      targets.forEach((node) => {
        if (node.classList.contains("is-in")) return;
        const rect = node.getBoundingClientRect();
        if (rect.top <= viewportBottom) {
          node.classList.add("is-in");
        }
      });
      root.querySelectorAll<HTMLElement>(".reveal-subtitle:not(.is-revealed)").forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.top <= viewportBottom && rect.bottom > 0) {
          node.classList.add("is-revealed");
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.01, rootMargin: "80px 0px 80px 0px" },
    );

    targets.forEach((node) => observer.observe(node));
    revealVisibleOrPassed();

    window.addEventListener("scroll", revealVisibleOrPassed, { passive: true });
    window.addEventListener("resize", revealVisibleOrPassed, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", revealVisibleOrPassed);
      window.removeEventListener("resize", revealVisibleOrPassed);
    };
  }, []);

  // Close search dropdown when clicking outside
  useEffect(() => {
    if (!searchDropdownOpen) return;
    const handleOutside = (event: PointerEvent) => {
      if (!searchWrapRef.current?.contains(event.target as Node)) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [searchDropdownOpen]);

  const restoreScrollPositionIfNeeded = useCallback(() => {
    document.body.style.overflow = "";
    const targetY = savedScrollYRef.current;
    if (Math.abs(window.scrollY - targetY) > 2) {
      const prev = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(0, targetY);
      window.requestAnimationFrame(() => {
        document.documentElement.style.scrollBehavior = prev;
      });
    }
  }, []);

  const pushModal = useCallback(
    (entry: ModalEntry, explicitOpener?: HTMLElement | null) => {
      const opener =
        explicitOpener ??
        (document.activeElement instanceof HTMLElement ? document.activeElement : null);

      setModalStack((prev) => {
        if (prev.length === 0) {
          savedScrollYRef.current = window.scrollY;
        }
        modalIdCounterRef.current += 1;
        return [...prev, { id: modalIdCounterRef.current, entry, opener }];
      });

      if (entry.type === "category") {
        const category = categories.find((item) => item.id === entry.categoryId);
        setExpandedCategoryQuestionId(
          entry.initialQuestionId ?? category?.questions[0]?.id ?? null,
        );
      }

      if (entry.type === "whatsapp") {
        setWhatsAppCopied(false);
        setWhatsAppDemoNoticeVisible(false);
      }
    },
    [categories],
  );

  const popModal = useCallback(() => {
    setModalStack((prev) => {
      if (prev.length === 0) return prev;
      const popped = prev[prev.length - 1];
      const next = prev.slice(0, -1);

      if (next.length === 0) {
        restoreScrollPositionIfNeeded();
      }

      window.requestAnimationFrame(() => {
        popped.opener?.focus();
      });

      return next;
    });
  }, [restoreScrollPositionIfNeeded]);

  const closeAllModals = useCallback(() => {
    setModalStack((prev) => {
      if (prev.length === 0) return prev;
      const rootOpener = prev[0]?.opener ?? null;
      restoreScrollPositionIfNeeded();
      window.requestAnimationFrame(() => {
        rootOpener?.focus();
      });
      return [];
    });
  }, [restoreScrollPositionIfNeeded]);

  // Body scroll lock, focus into active dialog, and Escape key handling
  useEffect(() => {
    if (!activeFrame) {
      document.body.style.overflow = "";
      return;
    }

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        popModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const focusTimer = window.requestAnimationFrame(() => {
      if (activeFrame.entry.type === "category" && activeFrame.entry.initialQuestionId) {
        const targetBtn = categoryQuestionRefs.current[activeFrame.entry.initialQuestionId];
        if (targetBtn) {
          targetBtn.scrollIntoView({ block: "nearest", behavior: "auto" });
          targetBtn.focus();
          return;
        }
      }
      modalPanelRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [activeFrame, popModal]);

  useEffect(() => {
    if (formPhase === "submitting") return;
    if (orientacionScrollRef.current) {
      orientacionScrollRef.current.scrollTop = 0;
    }
  }, [formPhase]);

  const handleActionClick = (action: AyudaAction, event: MouseEvent<HTMLElement>) => {
    if (action.type === "cart") {
      closeAllModals();
      onCartOpen();
      return;
    }
    if (action.type === "category") {
      pushModal(
        {
          type: "category",
          categoryId: action.categoryId,
          initialQuestionId: action.questionId,
        },
        event.currentTarget,
      );
      return;
    }
    if (action.type === "document") {
      pushModal({ type: "document", docId: action.docId }, event.currentTarget);
      return;
    }
    if (action.type === "whatsapp") {
      pushModal({ type: "whatsapp" }, event.currentTarget);
      return;
    }
    if (action.type === "orientacion") {
      pushModal({ type: "orientacion" }, event.currentTarget);
    }
  };

  const renderActionControl = (action: AyudaAction, key: string) => {
    if (action.type === "route") {
      return (
        <a
          key={key}
          href={action.href}
          className="ayuda-inline-action"
          onClick={(event) => {
            closeAllModals();
            navigateTo(event, action.href);
          }}
        >
          {action.label} <span aria-hidden="true">→</span>
        </a>
      );
    }
    return (
      <button
        key={key}
        type="button"
        className="ayuda-inline-action"
        onClick={(event) => handleActionClick(action, event)}
      >
        {action.label} <span aria-hidden="true">→</span>
      </button>
    );
  };

  const handleSelectSearchResult = (item: SearchResultItem, trigger: HTMLElement | null) => {
    setSearchDropdownOpen(false);
    if (item.target.kind === "faq") {
      const targetId = item.target.questionId;
      setOpenFaqId(targetId);
      window.requestAnimationFrame(() => {
        const btn = faqButtonRefs.current[targetId];
        if (btn) {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          btn.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
          btn.focus();
        }
      });
      return;
    }

    pushModal(
      {
        type: "category",
        categoryId: item.target.categoryId,
        initialQuestionId: item.target.questionId,
      },
      trigger ?? searchInputRef.current,
    );
  };

  const handleCopyWhatsApp = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(DEMO_WHATSAPP_NUMBER);
      } else {
        const helper = document.createElement("textarea");
        helper.value = DEMO_WHATSAPP_NUMBER;
        helper.setAttribute("readonly", "true");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      setWhatsAppCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setWhatsAppCopied(false);
      }, 3200);
    } catch {
      setWhatsAppCopied(false);
    }
  };

  const validateOrientationForm = (values: OrientationFormValues): OrientationFormErrors => {
    const errors: OrientationFormErrors = {};
    if (values.fullName.trim().length < 2) {
      errors.fullName = "Ingresa tu nombre completo (mínimo 2 caracteres).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      errors.email = "Ingresa un correo electrónico válido.";
    }
    if (values.phone.trim().length > 0 && values.phone.replace(/[^\d]/g, "").length < 6) {
      errors.phone = "Ingresa un número de teléfono válido o déjalo vacío.";
    }
    if (!values.reason.trim()) {
      errors.reason = "Selecciona el motivo de tu consulta.";
    }
    if (!values.message.trim()) {
      errors.message = "Escribe tu mensaje para que podamos orientarte.";
    } else if (values.message.length > 500) {
      errors.message = "El mensaje no puede superar los 500 caracteres.";
    }
    if (!values.acceptPrivacy) {
      errors.acceptPrivacy = "Debes aceptar la Política de privacidad para continuar.";
    }
    return errors;
  };

  const handleOrientationSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitLockRef.current || formPhase === "submitting") return;

    const validationErrors = validateOrientationForm(formValues);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const endpoint = HELP_INTEGRATION_CONFIG.orientationEndpoint || "/api/orientation";
    submitLockRef.current = true;
    setFormErrorDetail("");
    setFormPhase("submitting");

    try {
      const result = await submitOrientation(
        {
          fullName: formValues.fullName.trim(),
          email: formValues.email.trim(),
          phone: formValues.phone.trim() || null,
          reason: formValues.reason,
          message: formValues.message.trim(),
          source: "ayuda",
          acceptedPrivacyPolicy: formValues.acceptPrivacy,
        },
        endpoint,
      );

      if (!result.saved || !result.trackingCode) {
        setLastTrackingCode(null);
        setLastEmailSent(false);
        setFormErrorDetail(
          result.message ||
            "No pudimos procesar tu solicitud en este momento. Por favor, revisa tu conexión e inténtalo nuevamente.",
        );
        setFormPhase("error");
        return;
      }

      setLastTrackingCode(result.trackingCode);
      setLastSubmittedEmail(formValues.email.trim());
      setLastEmailSent(result.emailSent);
      setLastEmailWarning(
        result.emailSent
          ? ""
          : result.warning ||
              "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
      );
      setFormPhase("success");
    } finally {
      submitLockRef.current = false;
    }
  };

  const handleRetryOrientationEmail = async () => {
    if (!lastTrackingCode || retryingEmail) return;
    setRetryingEmail(true);
    try {
      const res = await retryOrientationEmail(lastTrackingCode);
      if (res.emailSent) {
        setLastEmailSent(true);
        setLastEmailWarning("");
      } else {
        setLastEmailWarning(
          res.warning ||
            "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
        );
      }
    } finally {
      setRetryingEmail(false);
    }
  };

  const resetFormForNewConsultation = () => {
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    submitLockRef.current = false;
    setFormValues(EMPTY_FORM_VALUES);
    setFormErrors({});
    setFormErrorDetail("");
    setLastTrackingCode(null);
    setLastSubmittedEmail("");
    setLastEmailSent(true);
    setLastEmailWarning("");
    setRetryingEmail(false);
    setFormPhase("form");
  };

  const activeEntry = activeFrame?.entry ?? null;

  const activeCategory: AyudaCategory | null =
    activeEntry?.type === "category"
      ? categories.find((cat) => cat.id === activeEntry.categoryId) ?? null
      : null;

  const activeDocument =
    activeEntry?.type === "document"
      ? storeDocuments.find((doc) => doc.id === activeEntry.docId) ?? null
      : null;

  const whatsAppSchedule = HELP_INTEGRATION_CONFIG.whatsappSchedule;
  const responseSla = HELP_INTEGRATION_CONFIG.responseSla;
  const supportEmail = HELP_INTEGRATION_CONFIG.supportEmail;

  const renderIllustrationAsset = (kind?: "cards" | "shipping" | "bottle") => {
    if (kind === "cards") {
      return (
        <img
          src={`${assetBase}/ayuda/cards.png`}
          alt="Ilustración de tarjetas bancarias"
          className="ayuda-accordion-art"
        />
      );
    }
    if (kind === "shipping") {
      return (
        <img
          src={`${assetBase}/ayuda/shipping.png`}
          alt="Ilustración de caja de envío y marcador de ubicación"
          className="ayuda-accordion-art"
        />
      );
    }
    if (kind === "bottle") {
      return (
        <img
          src={`${assetBase}/ayuda/bottle.png`}
          alt="Ilustración de producto de cuidado e higiene para mascota"
          className="ayuda-accordion-art"
        />
      );
    }
    return null;
  };

  return (
    <div className="page ayuda-page" ref={pageRef}>
      <HeaderComponent cartCount={cartCount} onCartOpen={onCartOpen} />

      <div className="blogs-breadcrumb-bar">
        <nav className="blogs-breadcrumb vac-breadcrumb" aria-label="Ruta de navegación">
          <a href="/" onClick={(event) => navigateTo(event, "/")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 10.5L12 3L21 10.5V20C21 20.5523 20.5523 21 20 21H15V14.5C15 13.9477 14.5523 13.5 14 13.5H10C9.44772 13.5 9 13.9477 9 14.5V21H4C3.44772 21 3 20.5523 3 20V10.5Z"
                stroke="#0B5C44"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Inicio</span>
          </a>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="blogs-breadcrumb-current" aria-current="page">
            Ayuda
          </span>
        </nav>
      </div>

      {/* Hero Banner matching full-width wave + dog & cat visual reference */}
      <section className="ayuda-hero" aria-labelledby="ayuda-hero-title">
        <svg
          className="ayuda-hero-waves-svg"
          viewBox="0 0 1440 460"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 414C380 412 780 312 1440 26V460H0Z"
            fill="#FFD05A"
          />
          <path
            d="M320 444C690 406 1070 290 1440 154V460H0V448C110 450 220 448 320 444Z"
            fill="#FD791E"
          />
          <path
            d="M520 454C850 422 1150 334 1440 236V460H0V456C180 458 360 457 520 454Z"
            fill="#015D4A"
          />
        </svg>

        <div className="ayuda-hero-pets-stage" aria-hidden="true">
          <img src={`${assetBase}/ayuda/hero_pets.png`} alt="" />
        </div>

        <svg
          className="ayuda-hero-fg-wave"
          viewBox="0 0 1440 460"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 436C420 448 840 424 1140 382C1300 359 1385 339 1440 324V460H0Z"
            fill="#FDFBF4"
          />
        </svg>

        <div className="ayuda-hero-inner">
          <div className="ayuda-hero-copy">
            <span className="ayuda-hero-pill">Centro de ayuda</span>
            <h1 id="ayuda-hero-title" className="vac-title-enter">
              ¿En qué te
              <br />
              ayudamos?
            </h1>
            <p className="ayuda-hero-subtitle">
              Encuentra respuestas sobre tu compra, envíos en Perú o el cuidado de tu mascota.
            </p>

            <div className="ayuda-search-wrap" ref={searchWrapRef}>
              <form
                className="ayuda-search-box"
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  setSearchDropdownOpen(true);
                  if (searchResults.length === 1) {
                    handleSelectSearchResult(searchResults[0], searchInputRef.current);
                  }
                }}
              >
                <img src={`${assetBase}/a5f7e.svg`} alt="" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onFocus={() => {
                    if (searchQuery.trim()) setSearchDropdownOpen(true);
                  }}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    setSearchQuery(nextVal);
                    setSearchDropdownOpen(nextVal.trim().length > 0);
                  }}
                  placeholder="Buscar una pregunta"
                  aria-label="Buscar una pregunta"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    className="ayuda-search-clear"
                    aria-label="Limpiar búsqueda"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchDropdownOpen(false);
                      searchInputRef.current?.focus();
                    }}
                  >
                    ×
                  </button>
                )}
              </form>

              {searchDropdownOpen && searchQuery.trim().length > 0 && (
                <div
                  className="ayuda-search-results"
                  role="region"
                  aria-label="Resultados de búsqueda"
                >
                  {searchResults.length > 0 ? (
                    <ul className="ayuda-search-list">
                      {searchResults.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            className="ayuda-search-result-btn"
                            onClick={(event) =>
                              handleSelectSearchResult(item, event.currentTarget)
                            }
                          >
                            <span className="ayuda-search-source">{item.sourceLabel}</span>
                            <strong>{item.question}</strong>
                            <span>{item.excerpt}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="ayuda-search-empty" role="status">
                      <strong>No encontramos una respuesta para esa búsqueda</strong>
                      <p>
                        Prueba con otras palabras clave o comunícate directamente por nuestros
                        canales de atención.
                      </p>
                      <div className="ayuda-search-empty-actions">
                        <button
                          type="button"
                          className="ayuda-btn-outline-coral"
                          onClick={(event) =>
                            pushModal({ type: "whatsapp" }, event.currentTarget)
                          }
                        >
                          Escribir por WhatsApp
                        </button>
                        <button
                          type="button"
                          className="ayuda-btn-green"
                          onClick={(event) =>
                            pushModal({ type: "orientacion" }, event.currentTarget)
                          }
                        >
                          Solicitar orientación
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <main className="ayuda-main">
        {/* 3 Pastel Category Cards Row */}
        <section className="ayuda-categories-section" aria-label="Categorías de ayuda">
          <div className="ayuda-categories-grid">
            {categories.map((category, index) => (
              <button
                key={category.id}
                type="button"
                className={`ayuda-category-card theme-${category.theme} vac-reveal`}
                style={{ ["--reveal-delay" as string]: `${index * 70}ms` }}
                onClick={(event) =>
                  pushModal({ type: "category", categoryId: category.id }, event.currentTarget)
                }
              >
                <span className="ayuda-category-icon">
                  <CategoryIcon id={category.id} />
                </span>
                <span className="ayuda-category-title">{category.title}</span>
                <span className="ayuda-category-arrow" aria-hidden="true">
                  →
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Preguntas frecuentes (Left) + Contáctanos (Right) */}
        <section
          className="ayuda-lower-split"
          aria-label="Preguntas frecuentes y canales de contacto"
        >
          <div id="preguntas-frecuentes" className="ayuda-faq-column vac-reveal">
            <div className="ayuda-heading-with-sparks">
              <TitleSparks side="left" />
              <h2>Preguntas frecuentes</h2>
            </div>

            <div className="ayuda-faq-list">
              {MAIN_FAQS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <article key={item.id} className={`ayuda-faq-item${isOpen ? " is-open" : ""}`}>
                    <button
                      ref={(node) => {
                        faqButtonRefs.current[item.id] = node;
                      }}
                      type="button"
                      className="ayuda-accordion-trigger"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    >
                      <span>{item.question}</span>
                      <span className="ayuda-accordion-sign" aria-hidden="true">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    {isOpen && (
                      <div id={`faq-panel-${item.id}`} className="ayuda-accordion-body">
                        {item.answer.map((paragraph, idx) => (
                          <p key={`${item.id}-p-${idx}`}>{paragraph}</p>
                        ))}
                        {item.actions && item.actions.length > 0 && (
                          <div className="ayuda-inline-actions">
                            {item.actions.map((action, idx) =>
                              renderActionControl(action, `${item.id}-act-${idx}`),
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          <aside
            className="ayuda-contact-column vac-reveal"
            style={{ ["--reveal-delay" as string]: "80ms" }}
            aria-labelledby="ayuda-contact-title"
          >
            <div className="ayuda-heading-with-sparks is-right">
              <h2 id="ayuda-contact-title">Contáctanos</h2>
              <TitleSparks side="right" />
            </div>

            <div className="ayuda-contact-stack">
              <article className="ayuda-contact-tile is-whatsapp">
                <div className="ayuda-contact-tile-top">
                  <span className="ayuda-contact-tile-icon" aria-hidden="true">
                    <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
                      <path
                        d="M6 12L18 5L30 12V24L18 31L6 24V12Z"
                        stroke="#0B5C44"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M6 12L18 19L30 12M18 19V31"
                        stroke="#0B5C44"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <div>
                    <h3>Ayuda con mi pedido</h3>
                    <p>
                      {whatsAppSchedule
                        ? `Recibe apoyo con tu compra o envío (${whatsAppSchedule}).`
                        : "Recibe apoyo con la compra, disponibilidad o el estado de tu pedido."}
                    </p>
                  </div>
                </div>
                <div className="ayuda-contact-tile-buttons">
                  <button
                    type="button"
                    className="ayuda-btn-green is-full"
                    onClick={(event) => pushModal({ type: "whatsapp" }, event.currentTarget)}
                  >
                    <WhatsAppGlyph size={17} />
                    <span>Escribir por WhatsApp</span>
                    <span aria-hidden="true">→</span>
                  </button>
                  <button
                    type="button"
                    className="ayuda-btn-subtle-link"
                    onClick={(event) => pushModal({ type: "whatsapp" }, event.currentTarget)}
                  >
                    Chatear ahora <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>

              <article className="ayuda-contact-tile is-orientacion">
                <div className="ayuda-contact-tile-top">
                  <span className="ayuda-contact-tile-icon" aria-hidden="true">
                    <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
                      <ellipse cx="10.5" cy="14" rx="2.5" ry="3.4" transform="rotate(-15 10.5 14)" stroke="#D45730" strokeWidth="2.1" />
                      <ellipse cx="16" cy="10.5" rx="2.5" ry="3.4" stroke="#D45730" strokeWidth="2.1" />
                      <ellipse cx="22" cy="11.5" rx="2.5" ry="3.4" transform="rotate(14 22 11.5)" stroke="#D45730" strokeWidth="2.1" />
                      <ellipse cx="26" cy="16.5" rx="2.3" ry="3.1" transform="rotate(28 26 16.5)" stroke="#D45730" strokeWidth="2.1" />
                      <path
                        d="M11 23.5C11 19.8 14.2 17.5 18 17.5C21.8 17.5 25 19.8 25 23.5C25 26 23 27.6 20.5 27.2C19.5 27 18.7 26.6 18 26.6C17.3 26.6 16.5 27 15.5 27.2C13 27.6 11 26 11 23.5Z"
                        stroke="#D45730"
                        strokeWidth="2.1"
                      />
                    </svg>
                  </span>
                  <div>
                    <h3>Dudas sobre un producto</h3>
                    <p>Te orientamos para elegir y usar el producto ideal para tu mascota.</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="ayuda-btn-green is-full"
                  onClick={(event) => pushModal({ type: "orientacion" }, event.currentTarget)}
                >
                  <span>Solicitar orientación</span>
                  <span aria-hidden="true">→</span>
                </button>
              </article>
            </div>
          </aside>
        </section>

        {/* Información de la tienda mint bar */}
        <section
          className="ayuda-legal-section vac-reveal"
          style={{ ["--reveal-delay" as string]: "60ms" }}
          aria-labelledby="ayuda-store-info-title"
        >
          <div className="ayuda-heading-with-sparks">
            <TitleSparks side="left" />
            <h2 id="ayuda-store-info-title">Información de la tienda</h2>
          </div>

          <div className="ayuda-legal-bar">
            {storeDocuments.map((doc) => (
              <button
                key={doc.id}
                type="button"
                className="ayuda-legal-link"
                onClick={(event) =>
                  pushModal({ type: "document", docId: doc.id }, event.currentTarget)
                }
              >
                <span className="ayuda-legal-icon" aria-hidden="true">
                  {doc.id === "terminos" ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <rect x="5" y="4" width="14" height="16" rx="2" stroke="#0B5C44" strokeWidth="1.9" />
                      <path d="M8.5 9H15.5M8.5 13H15.5M8.5 16.5H12.5" stroke="#0B5C44" strokeWidth="1.9" strokeLinecap="round" />
                    </svg>
                  ) : doc.id === "privacidad" ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M12 4L18.5 6.8V12.2C18.5 16 15.8 19 12 20C8.2 19 5.5 16 5.5 12.2V6.8L12 4Z" stroke="#0B5C44" strokeWidth="1.9" strokeLinejoin="round" />
                      <path d="M9.5 12.2L11.2 13.9L14.8 10.3" stroke="#0B5C44" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="7.5" stroke="#0B5C44" strokeWidth="1.9" />
                      <circle cx="9.5" cy="10" r="1.2" fill="#0B5C44" />
                      <circle cx="14.5" cy="11" r="1.1" fill="#0B5C44" />
                      <circle cx="11.2" cy="14.8" r="1.2" fill="#0B5C44" />
                    </svg>
                  )}
                </span>
                <strong>{doc.title}</strong>
                <span className="ayuda-legal-badge" aria-hidden="true">
                  ↗
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>

      <FooterComponent showNewsletter={true} />

      {/* Interactive Modal Layer */}
      {activeFrame && (
        <div
          className="ayuda-modal-backdrop"
          role="presentation"
          onClick={popModal}
        >
          {/* 1. Category Accordion Modal (Compras y pagos / Envíos y devoluciones / Uso de productos) */}
          {activeCategory && (
            <section
              ref={modalPanelRef}
              tabIndex={-1}
              className={`ayuda-modal ayuda-category-modal theme-${activeCategory.theme}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ayuda-cat-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <ModalCornerWaves
                topColor={
                  activeCategory.theme === "blue"
                    ? "#CFE9FA"
                    : activeCategory.theme === "coral"
                      ? "#FDBEB1"
                      : "#D1EAD9"
                }
                bottomLeftColor={
                  activeCategory.theme === "blue"
                    ? "#B0CDE2"
                    : activeCategory.theme === "coral"
                      ? "#FDBEB1"
                      : "#C9E6D3"
                }
                bottomRightColor={
                  activeCategory.theme === "coral" ? "#FAAC9C" : "#F6C84C"
                }
              />

              <button
                type="button"
                className="ayuda-modal-close"
                aria-label="Cerrar panel"
                onClick={popModal}
              >
                ×
              </button>

              <div className="ayuda-modal-scroll">
                <header className="ayuda-cat-modal-head">
                  <span className={`ayuda-cat-head-icon theme-${activeCategory.theme}`}>
                    <CategoryIcon id={activeCategory.id} />
                  </span>
                  <div className="ayuda-cat-head-copy">
                    <div className="ayuda-heading-with-sparks is-right">
                      <h2 id="ayuda-cat-modal-title">{activeCategory.panelTitle}</h2>
                      <TitleSparks side="right" />
                    </div>
                    <p>{activeCategory.panelSubtitle}</p>
                  </div>
                </header>

                <div className="ayuda-panel-accordion-list">
                  {activeCategory.questions.map((item) => {
                    const isOpen = expandedCategoryQuestionId === item.id;
                    return (
                      <article
                        key={item.id}
                        className={`ayuda-panel-faq-item theme-${activeCategory.theme}${
                          isOpen ? " is-open" : ""
                        }`}
                      >
                        <button
                          ref={(node) => {
                            categoryQuestionRefs.current[item.id] = node;
                          }}
                          type="button"
                          className="ayuda-accordion-trigger"
                          aria-expanded={isOpen}
                          aria-controls={`cat-q-${item.id}`}
                          onClick={() =>
                            setExpandedCategoryQuestionId(isOpen ? null : item.id)
                          }
                        >
                          <span>{item.question}</span>
                          <span className="ayuda-accordion-sign" aria-hidden="true">
                            {isOpen ? "−" : "+"}
                          </span>
                        </button>
                        {isOpen && (
                          <div
                            id={`cat-q-${item.id}`}
                            className={`ayuda-accordion-body${
                              item.illustration ? " has-art" : ""
                            }`}
                          >
                            <div className="ayuda-accordion-copy">
                              {item.answer.map((paragraph, idx) => (
                                <p key={`${item.id}-ans-${idx}`}>{paragraph}</p>
                              ))}
                              {item.actions && item.actions.length > 0 && (
                                <div className="ayuda-inline-actions">
                                  {item.actions.map((action, idx) =>
                                    renderActionControl(action, `${item.id}-act-${idx}`),
                                  )}
                                </div>
                              )}
                            </div>
                            {item.illustration && (
                              <div className="ayuda-accordion-art-wrap">
                                {renderIllustrationAsset(item.illustration)}
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>

                <div className={`ayuda-cat-callout theme-${activeCategory.theme}`}>
                  <div className="ayuda-cat-callout-left">
                    <span className="ayuda-cat-callout-icon" aria-hidden="true">
                      {activeCategory.theme === "blue" ? (
                        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
                          <path
                            d="M6 16C6 10.5 11.4 6 18 6C24.6 6 30 10.5 30 16C30 21.5 24.6 26 18 26C16.2 26 14.5 25.7 13 25L7 28.5L8.6 23.2C7 21.4 6 18.8 6 16Z"
                            stroke="#0B5C44"
                            strokeWidth="2.2"
                            strokeLinejoin="round"
                          />
                          <circle cx="13.5" cy="16" r="1.4" fill="#0B5C44" />
                          <circle cx="18" cy="16" r="1.4" fill="#0B5C44" />
                          <circle cx="22.5" cy="16" r="1.4" fill="#0B5C44" />
                        </svg>
                      ) : (
                        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
                          <path
                            d="M8 18V16C8 10.5 12.5 6 18 6C23.5 6 28 10.5 28 16V18"
                            stroke={activeCategory.theme === "coral" ? "#D45730" : "#0B5C44"}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                          <rect
                            x="5.5"
                            y="16"
                            width="4.5"
                            height="8"
                            rx="2.2"
                            stroke={activeCategory.theme === "coral" ? "#D45730" : "#0B5C44"}
                            strokeWidth="2"
                          />
                          <rect
                            x="26"
                            y="16"
                            width="4.5"
                            height="8"
                            rx="2.2"
                            stroke={activeCategory.theme === "coral" ? "#D45730" : "#0B5C44"}
                            strokeWidth="2"
                          />
                          <path
                            d="M28 24C28 27 25 28.5 20.5 28.5H18"
                            stroke={activeCategory.theme === "coral" ? "#D45730" : "#0B5C44"}
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                    </span>
                    <div>
                      <strong>¿Aún tienes dudas?</strong>
                      <span>
                        {activeCategory.theme === "blue"
                          ? "Escríbenos por WhatsApp y te ayudamos."
                          : "Nuestro equipo de ayuda está listo para apoyarte."}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ayuda-btn-green"
                    onClick={(event) => pushModal({ type: "whatsapp" }, event.currentTarget)}
                  >
                    <WhatsAppGlyph size={17} />
                    <span>
                      {activeCategory.theme === "blue" ? "Chatear ahora" : "Escribir por WhatsApp"}
                    </span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 2. Store Policy / Document Modal with Internal Scroll (Política de privacidad / Términos / Cookies) */}
          {activeDocument && (
            <section
              ref={modalPanelRef}
              tabIndex={-1}
              className="ayuda-modal ayuda-doc-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ayuda-doc-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <ModalCornerWaves
                topColor="#D1EAD9"
                bottomLeftColor="#D1EAD9"
                bottomRightColor="#F9B89E"
              />

              <button
                type="button"
                className="ayuda-modal-close"
                aria-label="Cerrar documento"
                onClick={popModal}
              >
                ×
              </button>

              <div className="ayuda-modal-scroll ayuda-doc-body" tabIndex={0}>
                <header className="ayuda-doc-hero">
                  <div className="ayuda-doc-hero-left">
                    <div className="ayuda-doc-brand-row">
                      <img src={`${assetBase}/d07a8.svg`} alt="ApuraPet" className="ayuda-doc-logo" />
                      <span className="ayuda-doc-divider" aria-hidden="true" />
                      <div>
                        <div className="ayuda-heading-with-sparks is-right">
                          <h2 id="ayuda-doc-modal-title">{activeDocument.title}</h2>
                          <TitleSparks side="right" />
                        </div>
                        <p>{activeDocument.subtitle}</p>
                        <span className="ayuda-doc-updated-pill">{activeDocument.updatedLabel}</span>
                      </div>
                    </div>
                  </div>
                  <div className="ayuda-doc-hero-art" aria-hidden="true">
                    <img src={`${assetBase}/ayuda/privacy_pets.png`} alt="" />
                  </div>
                </header>

                <div className="ayuda-doc-intro-banner">
                  <span className="ayuda-doc-intro-icon" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                      <rect x="6" y="10.5" width="12" height="9" rx="2" stroke="#0B5C44" strokeWidth="1.9" />
                      <path d="M8.5 10.5V8C8.5 6.1 10.1 4.5 12 4.5C13.9 4.5 15.5 6.1 15.5 8V10.5" stroke="#0B5C44" strokeWidth="1.9" />
                    </svg>
                  </span>
                  <p>{activeDocument.introNote}</p>
                </div>

                <div
                  className={`ayuda-doc-grid${
                    activeDocument.sections.length <= 4 ? " is-compact" : ""
                  }`}
                >
                  {activeDocument.sections.map((section, idx) => (
                    <article key={section.heading} className="ayuda-doc-card">
                      <PrivacySectionGlyph index={idx} />
                      <div className="ayuda-doc-card-body">
                        <div className="ayuda-doc-card-head">
                          <span className="ayuda-doc-num">{idx + 1}</span>
                          <h3>{section.heading}</h3>
                        </div>
                        {section.paragraphs.map((text, pIdx) => (
                          <p key={`${section.heading}-p-${pIdx}`}>{text}</p>
                        ))}
                        {section.bullets && section.bullets.length > 0 && (
                          <ul className="ayuda-doc-bullets">
                            {section.bullets.map((bullet, bIdx) => (
                              <li key={`${section.heading}-b-${bIdx}`}>{bullet}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </article>
                  ))}
                </div>

                {supportEmail && (
                  <div className="ayuda-doc-contact-strip">
                    <span>Consultas sobre tus datos:</span>
                    <a href={`mailto:${supportEmail}`} className="ayuda-btn-coral-pill">
                      {supportEmail} →
                    </a>
                  </div>
                )}

                <div className="ayuda-doc-cross-banner">
                  <span>También puedes revisar nuestros documentos vigentes:</span>
                  <div className="ayuda-doc-cross-links">
                    {storeDocuments
                      .filter((doc) => doc.id !== activeDocument.id)
                      .map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          className="ayuda-doc-cross-btn"
                          onClick={(event) =>
                            pushModal({ type: "document", docId: doc.id }, event.currentTarget)
                          }
                        >
                          {doc.title} <span aria-hidden="true">↗</span>
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              <footer className="ayuda-modal-footer">
                <button type="button" className="ayuda-btn-green" onClick={popModal}>
                  {modalStack.length > 1 ? "Volver al formulario" : "Cerrar"}
                </button>
              </footer>
            </section>
          )}

          {/* 3. Conectar por WhatsApp Modal */}
          {activeFrame.entry.type === "whatsapp" && (
            <section
              ref={modalPanelRef}
              tabIndex={-1}
              className="ayuda-modal ayuda-whatsapp-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ayuda-wa-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <ModalCornerWaves
                topColor="#D1EAD9"
                bottomLeftColor="#D1EAD9"
                bottomRightColor="#F6C84C"
              />

              <button
                type="button"
                className="ayuda-modal-close"
                aria-label="Cerrar panel de WhatsApp"
                onClick={popModal}
              >
                ×
              </button>

              <div className="ayuda-modal-scroll ayuda-wa-layout">
                <div className="ayuda-modal-logo-top">
                  <img src={`${assetBase}/d07a8.svg`} alt="ApuraPet" />
                </div>

                <div className="ayuda-wa-main-grid">
                  <div className="ayuda-wa-left">
                    <div className="ayuda-wa-title-row">
                      <span className="ayuda-wa-square-icon" aria-hidden="true">
                        <WhatsAppGlyph size={28} />
                      </span>
                      <div>
                        <h2 id="ayuda-wa-modal-title">Conectar por WhatsApp</h2>
                        <p>Vista de demostración del canal de atención por WhatsApp</p>
                      </div>
                    </div>

                    <div className="ayuda-wa-number-card">
                      <span className="ayuda-wa-phone-ico" aria-hidden="true">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M5 4.5H9L11 9L8.5 10.5C9.6 12.8 11.2 14.4 13.5 15.5L15 13L19.5 15V19C19.5 19.6 19 20 18.4 20C10.9 19.6 4.4 13.1 4 5.6C4 5 4.4 4.5 5 4.5Z"
                            stroke="#0B5C44"
                            strokeWidth="1.9"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>

                      <div className="ayuda-wa-number-meta">
                        <span>Nuestro número de contacto</span>
                        <strong>{DEMO_WHATSAPP_NUMBER}</strong>
                      </div>

                      <button
                        type="button"
                        className={`ayuda-wa-copy-btn${whatsAppCopied ? " is-copied" : ""}`}
                        aria-label={whatsAppCopied ? "Número copiado" : "Copiar número"}
                        onClick={handleCopyWhatsApp}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
                          <path d="M5 15H4C3.4 15 3 14.6 3 14V4C3 3.4 3.4 3 4 3H14C14.6 3 15 3.4 15 4V5" stroke="currentColor" strokeWidth="2" />
                        </svg>
                        <span>{whatsAppCopied ? "Número copiado" : "Copiar número"}</span>
                      </button>
                    </div>

                    {whatsAppSchedule && (
                      <div className="ayuda-wa-schedule-row">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <circle cx="12" cy="12" r="8.5" stroke="#0B5C44" strokeWidth="1.9" />
                          <path d="M12 7.5V12.5L15.2 14.2" stroke="#0B5C44" strokeWidth="1.9" strokeLinecap="round" />
                        </svg>
                        <div>
                          <strong>Horario de atención</strong>
                          <span>{whatsAppSchedule}</span>
                        </div>
                      </div>
                    )}

                    {whatsAppDemoNoticeVisible && (
                      <div className="ayuda-wa-demo-notice" role="status" aria-live="polite">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" stroke="#0B5C44" strokeWidth="1.9" />
                          <path d="M12 8.2V12.5" stroke="#0B5C44" strokeWidth="2" strokeLinecap="round" />
                          <circle cx="12" cy="15.8" r="1.1" fill="#0B5C44" />
                        </svg>
                        <p>¡Hola profesor, por motivos de seguridad no pudimos colocar un número</p>
                      </div>
                    )}
                  </div>

                  <div className="ayuda-wa-right-art" aria-hidden="true">
                    <img src={`${assetBase}/ayuda/wa_pets.png`} alt="" />
                  </div>
                </div>

                <div className="ayuda-wa-cta-bar">
                  <button
                    type="button"
                    className="ayuda-btn-green"
                    onClick={() => setWhatsAppDemoNoticeVisible(true)}
                  >
                    <WhatsAppGlyph size={17} />
                    <span>Abrir WhatsApp</span>
                    <span aria-hidden="true">→</span>
                  </button>

                  <button type="button" className="ayuda-btn-outline-coral" onClick={popModal}>
                    Cancelar
                  </button>
                </div>

                <PawFooterMark />
              </div>
            </section>
          )}

          {/* 4. Orientation Form / Success / Error Modal */}
          {activeFrame.entry.type === "orientacion" && (
            <section
              ref={modalPanelRef}
              tabIndex={-1}
              className={`ayuda-modal ayuda-orientacion-modal is-phase-${formPhase}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ayuda-orientacion-title"
              onClick={(event) => event.stopPropagation()}
            >
              <ModalCornerWaves
                topColor={formPhase === "error" ? "#FCCBC0" : "#D1EAD9"}
                bottomLeftColor="#D1EAD9"
                bottomRightColor={formPhase === "error" ? "#FAAC9C" : "#F6C84C"}
              />

              <button
                type="button"
                className="ayuda-modal-close"
                aria-label="Cerrar solicitud de orientación"
                onClick={closeAllModals}
              >
                ×
              </button>

              <div ref={orientacionScrollRef} className="ayuda-modal-scroll">
                {formPhase === "success" ? (
                  <div className="ayuda-result-shell" role="status">
                    <div className="ayuda-modal-logo-top">
                      <img src={`${assetBase}/d07a8.svg`} alt="ApuraPet" />
                    </div>

                    <div className="ayuda-result-hero">
                      <div className="ayuda-result-art" aria-hidden="true">
                        <img src={`${assetBase}/ayuda/corgi_ok.png`} alt="" />
                      </div>
                      <div className="ayuda-result-copy">
                        <div className="ayuda-heading-with-sparks is-right">
                          <h2 id="ayuda-orientacion-title">¡Orientación solicitada!</h2>
                          <TitleSparks side="right" />
                        </div>
                        <p>
                          Hemos recibido tu consulta. Nuestro equipo de especialistas la revisará y
                          te responderá muy pronto.
                        </p>
                        {lastTrackingCode && (
                          <p className="ayuda-demo-confirm-note">
                            Código de seguimiento: <strong>{lastTrackingCode}</strong>
                          </p>
                        )}
                        {lastEmailSent && lastSubmittedEmail && (
                          <p className="ayuda-email-sent-note">
                            Enviamos el acuse de recibo a <strong>{lastSubmittedEmail}</strong>.
                          </p>
                        )}
                        {!lastEmailSent && (
                          <div className="ayuda-email-warning-box" role="alert">
                            <p>
                              {lastEmailWarning ||
                                "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación"}
                            </p>
                            {lastTrackingCode && (
                              <button
                                type="button"
                                className="ayuda-retry-email-btn"
                                disabled={retryingEmail}
                                onClick={handleRetryOrientationEmail}
                              >
                                {retryingEmail
                                  ? "Reintentando envío..."
                                  : "Reintentar envío de correo"}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="ayuda-result-info-strip is-success">
                      <div className="ayuda-result-strip-cell">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <rect x="3.5" y="5.5" width="17" height="13" rx="2.2" stroke="#0B5C44" strokeWidth="1.9" />
                          <path d="M4.5 7L12 12.6L19.5 7" stroke="#0B5C44" strokeWidth="1.9" strokeLinecap="round" />
                        </svg>
                        <span>
                          {responseSla ? (
                            <>
                              Te responderemos en un plazo máximo de{" "}
                              <strong>{responseSla}</strong>.
                            </>
                          ) : (
                            "Te responderemos muy pronto por correo electrónico."
                          )}
                        </span>
                      </div>
                      <div className="ayuda-result-strip-cell">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <ellipse cx="7.5" cy="10" rx="1.6" ry="2.2" stroke="#0B5C44" strokeWidth="1.7" />
                          <ellipse cx="11.5" cy="7.8" rx="1.6" ry="2.2" stroke="#0B5C44" strokeWidth="1.7" />
                          <ellipse cx="15.5" cy="8.5" rx="1.6" ry="2.2" stroke="#0B5C44" strokeWidth="1.7" />
                          <path d="M7.5 16.5C7.5 13.9 9.7 12.5 12 12.5C14.3 12.5 16.5 13.9 16.5 16.5C16.5 18.2 15 19.2 13.3 18.9C12.7 18.8 12.3 18.5 12 18.5C11.7 18.5 11.3 18.8 10.7 18.9C9 19.2 7.5 18.2 7.5 16.5Z" stroke="#0B5C44" strokeWidth="1.7" />
                        </svg>
                        <span>Revisa tu correo y/o WhatsApp.</span>
                      </div>
                    </div>

                    <div className="ayuda-result-actions">
                      <button
                        type="button"
                        className="ayuda-btn-green"
                        onClick={() => {
                          resetFormForNewConsultation();
                          closeAllModals();
                        }}
                      >
                        Volver al Centro de Ayuda <span aria-hidden="true">→</span>
                      </button>
                      <button
                        type="button"
                        className="ayuda-btn-outline-coral"
                        onClick={resetFormForNewConsultation}
                      >
                        Hacer otra consulta
                      </button>
                    </div>

                    <PawFooterMark />
                  </div>
                ) : formPhase === "error" ? (
                  <div className="ayuda-result-shell" role="alert">
                    <div className="ayuda-modal-logo-top">
                      <img src={`${assetBase}/d07a8.svg`} alt="ApuraPet" />
                    </div>

                    <div className="ayuda-result-hero">
                      <div className="ayuda-result-art" aria-hidden="true">
                        <img src={`${assetBase}/ayuda/corgi_err.png`} alt="" />
                      </div>
                      <div className="ayuda-result-copy">
                        <div className="ayuda-heading-with-sparks is-right">
                          <h2 id="ayuda-orientacion-title">
                            No se pudo solicitar la orientación
                          </h2>
                          <TitleSparks side="right" />
                        </div>
                        <p>
                          {formErrorDetail ||
                            "Ocurrió un problema al enviarnos tu consulta. Por favor, revisa tu conexión e inténtalo nuevamente."}
                        </p>
                      </div>
                    </div>

                    <div className="ayuda-result-info-strip is-error">
                      <div className="ayuda-result-strip-cell">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M4.5 9.5C8.8 5.5 15.2 5.5 19.5 9.5M7.5 13C10.1 10.6 13.9 10.6 16.5 13M10.5 16.5C11.4 15.7 12.6 15.7 13.5 16.5" stroke="#D93829" strokeWidth="1.9" strokeLinecap="round" />
                          <circle cx="12" cy="18.8" r="1.1" fill="#D93829" />
                        </svg>
                        <span>Verifica tu conexión a internet.</span>
                      </div>
                      <div className="ayuda-result-strip-cell">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <rect x="5" y="4.5" width="14" height="15" rx="2" stroke="#D93829" strokeWidth="1.9" />
                          <path d="M8.5 9.5H15.5M8.5 13H15.5M8.5 16.2H12.5" stroke="#D93829" strokeWidth="1.9" strokeLinecap="round" />
                        </svg>
                        <span>Revisa que todos los campos estén completos.</span>
                      </div>
                      <div className="ayuda-result-strip-cell">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M18.5 10.5A6.5 6.5 0 0 0 6.5 8.5M5.5 13.5A6.5 6.5 0 0 0 17.5 15.5M18.5 6.5V10.5H14.5M5.5 17.5V13.5H9.5" stroke="#D93829" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>Intenta enviar la solicitud otra vez.</span>
                      </div>
                    </div>

                    <div className="ayuda-result-actions">
                      <button
                        type="button"
                        className="ayuda-btn-green"
                        onClick={() => setFormPhase("form")}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M19 11A7 7 0 0 0 6.5 7.5M5 13A7 7 0 0 0 17.5 16.5M19 6.5V11H14.5M5 17.5V13H9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>Intentar nuevamente</span>
                        <span aria-hidden="true">→</span>
                      </button>
                      <button
                        type="button"
                        className="ayuda-btn-outline-coral"
                        onClick={closeAllModals}
                      >
                        Volver al Centro de Ayuda
                      </button>
                    </div>

                    <PawFooterMark />
                  </div>
                ) : (
                  <div className="ayuda-orientacion-shell">
                    <header className="ayuda-cat-modal-head">
                      <span className="ayuda-cat-head-icon theme-green" aria-hidden="true">
                        <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
                          <path d="M9 18V16C9 11 13 7 18 7C23 7 27 11 27 16V18" stroke="#0B5C44" strokeWidth="2.2" strokeLinecap="round" />
                          <rect x="6.5" y="16" width="4.2" height="7.5" rx="2.1" stroke="#0B5C44" strokeWidth="2" />
                          <rect x="25.3" y="16" width="4.2" height="7.5" rx="2.1" stroke="#0B5C44" strokeWidth="2" />
                          <path d="M27.5 23.5C27.5 26.2 24.8 27.8 20.5 27.8H18" stroke="#0B5C44" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </span>
                      <div className="ayuda-cat-head-copy">
                        <div className="ayuda-heading-with-sparks is-right">
                          <h2 id="ayuda-orientacion-title">Solicitar orientación</h2>
                          <TitleSparks side="right" />
                        </div>
                        <p>
                          Cuéntanos tu consulta y nuestro equipo te brindará una orientación
                          personalizada para ti y tu mascota.
                        </p>
                      </div>
                    </header>

                    <form
                      className="ayuda-orientacion-form"
                      onSubmit={handleOrientationSubmit}
                      noValidate
                    >
                      <div className="ayuda-form-split-grid">
                        <div className="ayuda-form-left-fields">
                          <div className="ayuda-form-field">
                            <label htmlFor="ayuda-fullname">
                              Nombre completo <span className="ayuda-req">*</span>
                            </label>
                            <div
                              className={`ayuda-input-shell${
                                formErrors.fullName ? " is-invalid" : ""
                              }`}
                            >
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <circle cx="12" cy="8.5" r="3.5" stroke="#0B5C44" strokeWidth="1.8" />
                                <path d="M5.5 19.5C6.5 16.2 9 14.5 12 14.5C15 14.5 17.5 16.2 18.5 19.5" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" />
                              </svg>
                              <input
                                id="ayuda-fullname"
                                type="text"
                                value={formValues.fullName}
                                onChange={(event) => {
                                  const value = event.target.value;
                                  setFormValues((prev) => ({ ...prev, fullName: value }));
                                  setFormErrors((prev) => ({ ...prev, fullName: undefined }));
                                }}
                                placeholder="Ej. María Fernanda Torres"
                                aria-invalid={Boolean(formErrors.fullName)}
                                aria-describedby={formErrors.fullName ? "err-fullname" : undefined}
                              />
                            </div>
                            {formErrors.fullName && (
                              <span id="err-fullname" className="ayuda-field-error" role="alert">
                                {formErrors.fullName}
                              </span>
                            )}
                          </div>

                          <div className="ayuda-form-field">
                            <label htmlFor="ayuda-email">
                              Correo electrónico <span className="ayuda-req">*</span>
                            </label>
                            <div
                              className={`ayuda-input-shell${
                                formErrors.email ? " is-invalid" : ""
                              }`}
                            >
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <rect x="3.5" y="5.5" width="17" height="13" rx="2" stroke="#0B5C44" strokeWidth="1.8" />
                                <path d="M4.5 7L12 12.5L19.5 7" stroke="#0B5C44" strokeWidth="1.8" strokeLinecap="round" />
                              </svg>
                              <input
                                id="ayuda-email"
                                type="email"
                                value={formValues.email}
                                onChange={(event) => {
                                  const value = event.target.value;
                                  setFormValues((prev) => ({ ...prev, email: value }));
                                  setFormErrors((prev) => ({ ...prev, email: undefined }));
                                }}
                                placeholder="Ej. maria.torres@correo.com"
                                aria-invalid={Boolean(formErrors.email)}
                                aria-describedby={formErrors.email ? "err-email" : undefined}
                              />
                            </div>
                            {formErrors.email && (
                              <span id="err-email" className="ayuda-field-error" role="alert">
                                {formErrors.email}
                              </span>
                            )}
                          </div>

                          <div className="ayuda-form-field">
                            <label htmlFor="ayuda-phone">Teléfono (opcional)</label>
                            <div
                              className={`ayuda-input-shell${
                                formErrors.phone ? " is-invalid" : ""
                              }`}
                            >
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M5.5 4.5H9L10.8 8.8L8.5 10.2C9.5 12.4 11.2 14.1 13.4 15.1L14.8 12.8L19.1 14.6V18.1C19.1 18.7 18.6 19.2 18 19.2C10.9 18.8 5 12.9 4.6 5.8C4.6 5.1 5 4.5 5.5 4.5Z" stroke="#0B5C44" strokeWidth="1.8" strokeLinejoin="round" />
                              </svg>
                              <input
                                id="ayuda-phone"
                                type="tel"
                                value={formValues.phone}
                                onChange={(event) => {
                                  const value = event.target.value;
                                  setFormValues((prev) => ({ ...prev, phone: value }));
                                  setFormErrors((prev) => ({ ...prev, phone: undefined }));
                                }}
                                placeholder="Ej. 987 654 321"
                                aria-invalid={Boolean(formErrors.phone)}
                                aria-describedby={formErrors.phone ? "err-phone" : undefined}
                              />
                            </div>
                            {formErrors.phone && (
                              <span id="err-phone" className="ayuda-field-error" role="alert">
                                {formErrors.phone}
                              </span>
                            )}
                          </div>

                          <div className="ayuda-form-field">
                            <label htmlFor="ayuda-reason">
                              Motivo de la consulta <span className="ayuda-req">*</span>
                            </label>
                            <div
                              className={`ayuda-input-shell${
                                formErrors.reason ? " is-invalid" : ""
                              }`}
                            >
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M8 7H19M8 12H19M8 17H15M4.5 7H5M4.5 12H5M4.5 17H5" stroke="#0B5C44" strokeWidth="1.9" strokeLinecap="round" />
                              </svg>
                              <select
                                id="ayuda-reason"
                                value={formValues.reason}
                                onChange={(event) => {
                                  const value = event.target.value;
                                  setFormValues((prev) => ({ ...prev, reason: value }));
                                  setFormErrors((prev) => ({ ...prev, reason: undefined }));
                                }}
                                aria-invalid={Boolean(formErrors.reason)}
                                aria-describedby={formErrors.reason ? "err-reason" : undefined}
                              >
                                <option value="">Selecciona una opción</option>
                                {ORIENTATION_REASONS.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                            </div>
                            {formErrors.reason && (
                              <span id="err-reason" className="ayuda-field-error" role="alert">
                                {formErrors.reason}
                              </span>
                            )}
                          </div>

                          <div className="ayuda-form-field">
                            <label htmlFor="ayuda-message">
                              Mensaje <span className="ayuda-req">*</span>
                            </label>
                            <div
                              className={`ayuda-textarea-shell${
                                formErrors.message ? " is-invalid" : ""
                              }`}
                            >
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M5 12C5 8.1 8.1 5 12 5C15.9 5 19 8.1 19 12C19 15.9 15.9 19 12 19C10.8 19 9.7 18.7 8.7 18.2L5.5 19.2L6.3 16.3C5.5 15 5 13.6 5 12Z" stroke="#0B5C44" strokeWidth="1.8" strokeLinejoin="round" />
                              </svg>
                              <textarea
                                id="ayuda-message"
                                rows={3}
                                maxLength={500}
                                value={formValues.message}
                                onChange={(event) => {
                                  const value = event.target.value.slice(0, 500);
                                  setFormValues((prev) => ({ ...prev, message: value }));
                                  setFormErrors((prev) => ({ ...prev, message: undefined }));
                                }}
                                placeholder="Cuéntanos en detalle tu duda, necesidad o el caso de tu mascota..."
                                aria-invalid={Boolean(formErrors.message)}
                                aria-describedby={formErrors.message ? "err-message" : undefined}
                              />
                              <span
                                className={`ayuda-char-count${
                                  formValues.message.length >= 470 ? " is-near-limit" : ""
                                }`}
                                aria-live="polite"
                              >
                                {formValues.message.length} / 500 caracteres
                              </span>
                            </div>
                            {formErrors.message && (
                              <span id="err-message" className="ayuda-field-error" role="alert">
                                {formErrors.message}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="ayuda-form-right-aside">
                          <div className="ayuda-response-time-card">
                            <span className="ayuda-response-clock" aria-hidden="true">
                              <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
                                <circle cx="18" cy="18" r="12.5" stroke="#0B5C44" strokeWidth="2.3" />
                                <path d="M18 11V18.5L22.5 21" stroke="#0B5C44" strokeWidth="2.3" strokeLinecap="round" />
                              </svg>
                            </span>
                            <div>
                              <div className="ayuda-heading-with-sparks is-right">
                                <h3>Tiempo de respuesta</h3>
                                <TitleSparks side="right" />
                              </div>
                              <p>
                                {responseSla
                                  ? `Te responderemos en un plazo máximo de ${responseSla} por correo electrónico.`
                                  : "Nuestro equipo revisará tu consulta y te responderá muy pronto por correo electrónico."}
                              </p>
                            </div>
                          </div>

                          <div className="ayuda-form-pets-art" aria-hidden="true">
                            <img src={`${assetBase}/ayuda/form_pets.png`} alt="" />
                          </div>
                        </div>
                      </div>

                      <div className="ayuda-form-privacy-bar">
                        <label className="ayuda-checkbox-row" htmlFor="ayuda-accept-privacy">
                          <input
                            id="ayuda-accept-privacy"
                            type="checkbox"
                            checked={formValues.acceptPrivacy}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setFormValues((prev) => ({ ...prev, acceptPrivacy: checked }));
                              setFormErrors((prev) => ({ ...prev, acceptPrivacy: undefined }));
                            }}
                            aria-invalid={Boolean(formErrors.acceptPrivacy)}
                            aria-describedby={formErrors.acceptPrivacy ? "err-privacy" : undefined}
                          />
                          <span>
                            Acepto el tratamiento de mis datos personales según la{" "}
                            <button
                              type="button"
                              className="ayuda-inline-policy-link"
                              onClick={(event) =>
                                pushModal({ type: "document", docId: "privacidad" }, event.currentTarget)
                              }
                            >
                              Política de privacidad
                            </button>{" "}
                            de ApuraPet. <span className="ayuda-req">*</span>
                          </span>
                        </label>
                        {formErrors.acceptPrivacy && (
                          <span id="err-privacy" className="ayuda-field-error" role="alert">
                            {formErrors.acceptPrivacy}
                          </span>
                        )}
                      </div>

                      <div className="ayuda-form-submit-row">
                        <button
                          type="button"
                          className="ayuda-btn-mint"
                          onClick={closeAllModals}
                          disabled={formPhase === "submitting"}
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="ayuda-btn-primary"
                          disabled={formPhase === "submitting"}
                        >
                          <span>
                            {formPhase === "submitting" ? "Enviando…" : "Enviar solicitud"}
                          </span>
                          <span aria-hidden="true">→</span>
                        </button>
                      </div>

                      <PawFooterMark />
                    </form>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
