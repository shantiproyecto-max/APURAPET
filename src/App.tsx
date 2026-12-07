import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import AyudaPage from "./AyudaPage";
import { AccountErrorBoundary, AccountProvider, useAccount } from "./AuthContext";
import CheckoutPages, {
  type CheckoutOrderConfirmResult,
  type CheckoutOrderEmailStatus,
  type CheckoutStep,
} from "./CheckoutPages";
import MiCuentaPage, { type CuentaSection } from "./MiCuentaPage";
import MiPerfilPage from "./MiPerfilPage";
import NosotrosPage from "./NosotrosPage";
import OrientationConsultModal from "./OrientationConsultModal";
import PillSelect from "./PillSelect";
import Product3DViewerPage from "./Product3DViewerPage";
import ProductDetailPage from "./ProductDetailPage";
import VideotutorialesPage from "./VideotutorialesPage";
import VideotutorialPlayerPage from "./VideotutorialPlayerPage";
import { recordDemoOrder } from "./accountService";
import {
  isValidEmail,
  retryDemoOrderEmail,
  submitDemoOrder,
  subscribeNewsletter,
} from "./emailApi";
import {
  type CartItem,
  type ConfirmedOrder,
  type DeliveryFormData,
  EMPTY_DELIVERY_FORM,
  loadStoredCart,
  loadStoredDelivery,
  loadStoredGuestFavorites,
  saveStoredCart,
  saveStoredDelivery,
  saveStoredGuestFavorites,
} from "./checkoutData";
import {
  CATALOG_CATEGORIES,
  CATALOG_SPECIES,
  catalogFilterMetadataById,
  catalogProducts,
  getProductVideoPosterUrl,
  productSheetsById,
  productTutorialsById,
  resolveCatalogSpeciesFromParam,
  type CatalogBrandOption,
  type CatalogCategorySlug,
  type CatalogFormatOption,
  type CatalogLifeStageOption,
  type CatalogNeedOption,
  type CatalogProduct,
  type CatalogSpeciesSlug,
} from "./productSheetsData";

const A = "/assets";
const HERO_VIDEO_SRC = `${A}/apurapet-hero.mp4`;
const HERO_MOBILE_VIDEO_SRC = `${A}/aistudio/Kitten_and_puppy_interacting_eaedf386_0c99fefb.mp4`;
const HERO_MOBILE_POSTER_SRC = `${A}/hero-mobile-poster.jpg`;
const PRODUCTS_HERO_VIDEO_SRC = `${A}/apurapet-products-hero.mp4`;
const PRODUCTS_MOBILE_VIDEO_SRC = `${A}/aistudio/Parrot_peeking_into_frame_97858ebe_a957c907.mp4`;
const PRODUCTS_MOBILE_POSTER_SRC = `${A}/products-mobile-poster.jpg`;

function scrollPageTop() {
  const previous = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  window.requestAnimationFrame(() => {
    document.documentElement.style.scrollBehavior = previous;
  });
}

function navigateToPath(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
  const hashIndex = path.indexOf("#");
  if (hashIndex !== -1) {
    const hashId = path.slice(hashIndex + 1);
    window.requestAnimationFrame(() => {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: "auto" });
      } else {
        scrollPageTop();
      }
    });
    return;
  }
  scrollPageTop();
  window.requestAnimationFrame(scrollPageTop);
}

function navigateTo(event: React.MouseEvent<HTMLAnchorElement>, path: string) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigateToPath(path);
}

type Product = CatalogProduct;

const ShopHeaderContext = createContext<{
  favoriteCount: number;
  onFavoritesOpen?: () => void;
  isSignedIn?: boolean;
  accountName?: string;
  onAccountOpen?: () => void;
  searchQuery?: string;
  setSearchQuery?: (value: string) => void;
}>({ favoriteCount: 0 });

const HEADER_FEATURED_SEARCH_PRODUCTS = [
  {
    id: "churu-4-tubos-pollo",
    label: "Churu (4 tubos) Pollo - Comida húmeda",
    image: "5834b.png",
  },
  {
    id: "applaws-para-gato",
    label: "Applaws para gato - Natural",
    image: "6e95e.png",
  },
] as const;

const HEADER_POPULAR_SEARCHES = [
  "Comida para gato",
  "Comida para perro",
  "Comida húmeda",
] as const;

const HEADER_FEATURED_BRANDS = ["Churu", "Applaws"] as const;

const SEARCH_STOPWORDS = new Set(["para", "de", "y", "en", "con", "el", "la", "los", "las"]);

function normalizeSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function buildProductSearchHaystack(product: CatalogProduct): string {
  const meta = catalogFilterMetadataById[product.id];
  const sheet = productSheetsById[product.id];
  const tutorial = productTutorialsById[product.id];
  const categoryLabels = meta
    ? meta.categories
        .map((slug) => CATALOG_CATEGORIES.find((cat) => cat.slug === slug)?.label ?? slug)
        .join(" ")
    : "";

  const extraKeywords: string[] = [];
  if (meta) {
    if (meta.brand === "Inaba") extraKeywords.push("churu");
    if (meta.brand === "Ecaderm") extraKeywords.push("eca derm eca-derm");
    if (meta.brand === "Ecaklin") extraKeywords.push("eca klin");
    if (meta.formats.includes("Alimento") || meta.formats.includes("Snack")) {
      extraKeywords.push("comida alimento nutricion");
    }
  }
  if (product.id === "churu-4-tubos-pollo" || product.id === "applaws-para-gato") {
    extraKeywords.push("comida humeda gato gatos");
  }
  if (product.id === "ricocan-cachorros" || product.id === "de-patas-cachorro") {
    extraKeywords.push("comida perro perros cachorro cachorros");
  }
  if (tutorial) {
    extraKeywords.push(tutorial.pets.join(" "));
  }
  if (sheet) {
    extraKeywords.push(sheet.speciesBadge, sheet.categoryBadge);
  }

  return normalizeSearchText(
    [
      product.name,
      product.description,
      product.presentation,
      product.tags.join(" "),
      meta?.brand ?? "",
      meta?.formats.join(" ") ?? "",
      meta?.needs.join(" ") ?? "",
      categoryLabels,
      extraKeywords.join(" "),
    ].join(" "),
  );
}

const catalogSearchHaystackById: Record<string, string> = Object.fromEntries(
  catalogProducts.map((product) => [product.id, buildProductSearchHaystack(product)]),
);

function matchesCatalogSearch(product: CatalogProduct, rawQuery: string): boolean {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) return true;
  const haystack = catalogSearchHaystackById[product.id] ?? normalizeSearchText(product.name);
  if (haystack.includes(normalizedQuery)) return true;

  const rawTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const meaningfulTokens = rawTokens.filter((token) => !SEARCH_STOPWORDS.has(token));
  const tokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;
  return tokens.every((token) => haystack.includes(token));
}

function resolveBrandFilterFromParam(rawBrand: string): CatalogBrandOption | null {
  const normalized = normalizeSearchText(rawBrand);
  if (!normalized) return null;
  if (normalized === "churu" || normalized === "inaba") return "Inaba";
  return (
    (
      [
        "Ecaklin",
        "Ecaderm",
        "Ecaótic",
        "Applaws",
        "Inaba",
        "Vetoquinol",
        "Petmedica",
        "Ricocan",
        "De Patas",
      ] as CatalogBrandOption[]
    ).find((brand) => normalizeSearchText(brand) === normalized) ?? null
  );
}

const categories: {
  title: string;
  slug: CatalogCategorySlug;
  color: string;
  image: string;
}[] = [
  { title: "Higiene\ny baño", slug: "higiene-y-bano", color: "#fee8b4", image: "cat-higiene.png" },
  {
    title: "Cuidado\ndel pelaje",
    slug: "cuidado-del-pelaje",
    color: "#c3e4f6",
    image: "cat-pelaje.png",
  },
  {
    title: "Cuidado\nespecial",
    slug: "cuidado-especial",
    color: "#fed2ca",
    image: "cat-especial.png",
  },
  {
    title: "Bienestar\ndiario",
    slug: "bienestar-diario",
    color: "#daefe0",
    image: "cat-bienestar.png",
  },
];

const products: Product[] = catalogProducts;

function updateCarouselCurve(carousel: HTMLElement) {
  if (window.innerWidth <= 700) {
    carousel.querySelectorAll<HTMLElement>(".product-card").forEach((card) => {
      card.style.setProperty("--curve-scale", "1");
      card.style.setProperty("--curve-angle", "0deg");
      card.style.setProperty("--curve-lift", "0px");
    });
    return;
  }

  const bounds = carousel.getBoundingClientRect();
  const center = bounds.left + bounds.width / 2;
  const radius = bounds.width / 2;

  carousel.querySelectorAll<HTMLElement>(".product-card").forEach((card) => {
    const cardBounds = card.getBoundingClientRect();
    const cardCenter = cardBounds.left + cardBounds.width / 2;
    const position = Math.max(-1.2, Math.min(1.2, (cardCenter - center) / radius));
    const distance = Math.min(1, Math.abs(position));
    const scale = 0.94 + distance * 0.065;
    const angle = -position * 11;
    const lift = distance * -8;

    card.style.setProperty("--curve-scale", scale.toFixed(4));
    card.style.setProperty("--curve-angle", `${angle.toFixed(3)}deg`);
    card.style.setProperty("--curve-lift", `${lift.toFixed(2)}px`);
  });
}

function IconButton({
  src,
  label,
  onClick,
  children,
}: {
  src?: string;
  label: string;
  onClick?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <button type="button" className="icon-button" aria-label={label} onClick={onClick}>
      {children ?? (src ? <img src={`${A}/${src}`} alt="" /> : null)}
    </button>
  );
}

function NavChevron({ rotated = false }: { rotated?: boolean }) {
  return (
    <svg
      className={`nav-chevron${rotated ? " is-open" : ""}`}
      viewBox="0 0 12 8"
      width="10"
      height="6"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1.5 1.75L6 6.25L10.5 1.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeaderProfileIcon() {
  return (
    <svg
      className="nav-profile-svg"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="7.2" r="4.1" stroke="currentColor" strokeWidth="2" />
      <path
        d="M3.2 21.2C3.7 15.8 7.1 13.5 12 13.5C16.9 13.5 20.3 15.8 20.8 21.2H3.2Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Header({
  cartCount = 0,
  favoriteCount,
  onCartOpen,
  onFavoritesOpen,
}: {
  cartCount?: number;
  favoriteCount?: number;
  onCartOpen?: () => void;
  onFavoritesOpen?: () => void;
}) {
  const shopHeader = useContext(ShopHeaderContext);
  const resolvedFavoriteCount = favoriteCount ?? shopHeader.favoriteCount;
  const resolvedFavoritesOpen = onFavoritesOpen ?? shopHeader.onFavoritesOpen;
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const [learnMenuOpen, setLearnMenuOpen] = useState(false);
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const searchQuery =
    shopHeader.searchQuery !== undefined ? shopHeader.searchQuery : localSearchQuery;
  const setSearchQuery = shopHeader.setSearchQuery ?? setLocalSearchQuery;
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const normalizedSearch = normalizeSearchText(searchQuery);
  const searchMatches = normalizedSearch
    ? catalogProducts.filter((item) => matchesCatalogSearch(item, searchQuery)).slice(0, 6)
    : [];

  useEffect(() => {
    const headerEl = headerRef.current;
    if (!headerEl) return;
    const syncHeaderOffset = () => {
      const height = Math.ceil(headerEl.getBoundingClientRect().height);
      if (height > 0) {
        document.documentElement.style.setProperty("--header-sticky-offset", `${height}px`);
      }
    };
    syncHeaderOffset();
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncHeaderOffset) : null;
    observer?.observe(headerEl);
    window.addEventListener("resize", syncHeaderOffset);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncHeaderOffset);
    };
  }, []);

  useEffect(() => {
    const handleOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!headerRef.current?.contains(target)) {
        setProductMenuOpen(false);
        setLearnMenuOpen(false);
      }
      if (!searchWrapRef.current?.contains(target)) {
        setSearchOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProductMenuOpen(false);
        setLearnMenuOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const openBlogs = (event: React.MouseEvent<HTMLAnchorElement>) => {
    setLearnMenuOpen(false);
    setProductMenuOpen(false);
    setSearchOpen(false);
    navigateTo(event, "/aprende/blogs");
  };

  const openVideotutoriales = (event: React.MouseEvent<HTMLAnchorElement>) => {
    setLearnMenuOpen(false);
    setProductMenuOpen(false);
    setSearchOpen(false);
    navigateTo(event, "/aprende/videotutoriales");
  };

  const openSearchBar = () => {
    setProductMenuOpen(false);
    setLearnMenuOpen(false);
    setSearchOpen(true);
    searchInputRef.current?.focus();
  };

  const executeCatalogSearch = (rawTerm: string) => {
    const trimmed = rawTerm.trim();
    setSearchQuery(trimmed);
    setSearchOpen(false);
    if (!trimmed) {
      navigateToPath("/productos#catalogo");
      return;
    }
    navigateToPath(`/productos?q=${encodeURIComponent(trimmed)}#catalogo`);
  };

  const handleSelectPopularQuery = (term: string) => {
    executeCatalogSearch(term);
  };

  const handleSelectBrand = (brand: string) => {
    setSearchQuery("");
    setSearchOpen(false);
    navigateToPath(`/productos?marca=${encodeURIComponent(brand)}#catalogo`);
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    if (!normalizedSearch) return;
    event.preventDefault();
    executeCatalogSearch(searchQuery);
  };

  return (
    <header className="site-header" ref={headerRef}>
      <div className="utility-bar">
        <span>
          <img src={`${A}/01813.svg`} alt="" /> Envíos a todo el Perú
        </span>
        <i aria-hidden="true" />
        <span>
          <img src={`${A}/d2349.svg`} alt="" /> Compra segura
        </span>
        <i aria-hidden="true" />
        <span className="utility-vet">
          <img src={`${A}/264d6.svg`} alt="" /> Contenido con respaldo veterinario
        </span>
        <span className="promo">
          <img src={`${A}/f6509.svg`} alt="" /> ¡Descubre nuestras promociones!
        </span>
      </div>
      <nav className="main-nav" aria-label="Navegación principal">
        <a
          className="logo"
          href="/"
          onClick={(event) => {
            setLearnMenuOpen(false);
            setProductMenuOpen(false);
            setSearchOpen(false);
            navigateTo(event, "/");
          }}
          aria-label="ApuraPet, inicio"
        >
          <img src={`${A}/d07a8.svg`} alt="ApuraPet" />
        </a>
        <div className="nav-links">
          <span className="product-nav">
            <a
              href="/productos"
              onClick={(event) => {
                setProductMenuOpen(false);
                setLearnMenuOpen(false);
                setSearchOpen(false);
                navigateTo(event, "/productos");
              }}
            >
              Productos
            </a>
            <button
              type="button"
              aria-label="Abrir categorías de productos"
              aria-expanded={productMenuOpen}
              onClick={() => {
                setLearnMenuOpen(false);
                setSearchOpen(false);
                setProductMenuOpen((open) => !open);
              }}
            >
              <NavChevron rotated={productMenuOpen} />
            </button>
            {productMenuOpen && (
              <span className="product-menu">
                <a
                  href="/productos#catalogo"
                  onClick={(event) => {
                    setProductMenuOpen(false);
                    navigateTo(event, "/productos#catalogo");
                  }}
                >
                  Catálogo general
                </a>
                <a
                  href="/productos#categorias"
                  onClick={(event) => {
                    setProductMenuOpen(false);
                    navigateTo(event, "/productos#categorias");
                  }}
                >
                  Categorías
                </a>
              </span>
            )}
          </span>
          <a
            href="/encuentra-el-ideal"
            onClick={(event) => {
              setLearnMenuOpen(false);
              setProductMenuOpen(false);
              setSearchOpen(false);
              navigateTo(event, "/encuentra-el-ideal");
            }}
          >
            Encuentra el ideal
          </a>
          <span className="learn-nav">
            <button
              type="button"
              className="learn-trigger"
              aria-haspopup="menu"
              aria-expanded={learnMenuOpen}
              onClick={() => {
                setProductMenuOpen(false);
                setSearchOpen(false);
                setLearnMenuOpen((open) => !open);
              }}
            >
              <span>Aprende</span>
              <NavChevron rotated={learnMenuOpen} />
            </button>
            {learnMenuOpen && (
              <div className="learn-menu" role="menu" aria-label="Opciones de Aprende">
                <a
                  role="menuitem"
                  className="learn-option"
                  href="/aprende/videotutoriales"
                  onClick={openVideotutoriales}
                >
                  Videotutoriales
                </a>
                <a
                  role="menuitem"
                  className="learn-option"
                  href="/aprende/blogs"
                  onClick={openBlogs}
                >
                  Blogs
                </a>
              </div>
            )}
          </span>
          <a
            href="/nosotros"
            onClick={(event) => {
              setLearnMenuOpen(false);
              setProductMenuOpen(false);
              setSearchOpen(false);
              navigateTo(event, "/nosotros");
            }}
          >
            Nosotros
          </a>
          <a
            href="/ayuda"
            onClick={(event) => {
              setLearnMenuOpen(false);
              setProductMenuOpen(false);
              setSearchOpen(false);
              navigateTo(event, "/ayuda");
            }}
          >
            Ayuda
          </a>
        </div>
        <div className="header-search-wrap" ref={searchWrapRef}>
          <label
            className={`search${searchOpen ? " is-active" : ""}`}
            onClick={openSearchBar}
          >
            <img src={`${A}/a5f7e.svg`} alt="" />
            <input
              ref={searchInputRef}
              type="search"
              aria-label="Buscar"
              aria-expanded={searchOpen}
              aria-haspopup="listbox"
              placeholder="¿Qué necesita tu mascota?"
              value={searchQuery}
              onFocus={() => {
                setProductMenuOpen(false);
                setLearnMenuOpen(false);
                setSearchOpen(true);
              }}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
            />
          </label>
          {searchOpen && (
            <div
              className="header-search-results"
              role="listbox"
              aria-label="Sugerencias y resultados de búsqueda"
              onMouseDown={(event) => {
                if ((event.target as HTMLElement).closest("a, button") === null) {
                  event.preventDefault();
                  searchInputRef.current?.focus();
                }
              }}
            >
              {normalizedSearch.length === 0 ? (
                <>
                  <div className="header-search-section">
                    <div className="header-search-section-title">Productos</div>
                    <div className="header-search-section-list">
                      {HEADER_FEATURED_SEARCH_PRODUCTS.map((item) => (
                        <a
                          key={item.id}
                          href={`/productos/${item.id}`}
                          className="header-search-product-item"
                          role="option"
                          aria-selected={false}
                          onClick={(event) => {
                            setSearchOpen(false);
                            navigateTo(event, `/productos/${item.id}`);
                          }}
                        >
                          <img
                            className="header-search-product-thumb"
                            src={`${A}/${item.image}`}
                            alt={item.label}
                          />
                          <span>{item.label}</span>
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="header-search-section">
                    <div className="header-search-section-title">Lo más buscado</div>
                    <div className="header-search-section-list">
                      {HEADER_POPULAR_SEARCHES.map((term) => (
                        <button
                          key={term}
                          type="button"
                          className="header-search-text-item"
                          role="option"
                          aria-selected={false}
                          onClick={() => handleSelectPopularQuery(term)}
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="header-search-section">
                    <div className="header-search-section-title">Marcas</div>
                    <div className="header-search-section-list">
                      {HEADER_FEATURED_BRANDS.map((brand) => (
                        <button
                          key={brand}
                          type="button"
                          className="header-search-text-item"
                          role="option"
                          aria-selected={false}
                          onClick={() => handleSelectBrand(brand)}
                        >
                          {brand}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : searchMatches.length > 0 ? (
                <div className="header-search-section">
                  <div className="header-search-section-title">Coincidencias</div>
                  <div className="header-search-section-list">
                    {searchMatches.map((item) => {
                      const brandName = catalogFilterMetadataById[item.id]?.brand;
                      const targetPath = item.hasDetailSheet
                        ? `/productos/${item.id}`
                        : `/productos?q=${encodeURIComponent(item.name)}#catalogo`;
                      return (
                        <a
                          key={item.id}
                          href={targetPath}
                          className="header-search-product-item header-search-match-item"
                          role="option"
                          aria-selected={false}
                          onClick={(event) => {
                            setSearchOpen(false);
                            navigateTo(event, targetPath);
                          }}
                        >
                          <img
                            className="header-search-product-thumb"
                            src={`${A}/${item.image}`}
                            alt={item.name}
                          />
                          <span className="header-search-match-copy">
                            <strong>{item.name}</strong>
                            <small>
                              {brandName ? `${brandName} · ` : ""}
                              {item.price}
                            </small>
                          </span>
                        </a>
                      );
                    })}
                    <button
                      type="button"
                      className="header-search-view-all"
                      onClick={() => executeCatalogSearch(searchQuery)}
                    >
                      Ver resultados en el catálogo →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="header-search-section">
                  <div className="header-search-notice" role="status">
                    <strong>No encontramos coincidencias para «{searchQuery.trim()}».</strong>
                    <span>
                      Prueba con otro nombre, marca o categoría, o sigue escribiendo.
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="nav-actions">
          <span className="account-action">
            <IconButton
              label={
                shopHeader.isSignedIn
                  ? `Mi cuenta (${shopHeader.accountName || "perfil"})`
                  : "Mi perfil"
              }
              onClick={() => {
                setProductMenuOpen(false);
                setLearnMenuOpen(false);
                setSearchOpen(false);
                shopHeader.onAccountOpen?.();
              }}
            >
              <HeaderProfileIcon />
            </IconButton>
          </span>
          <span className="cart-action fav-action">
            <IconButton
              src="7eaff.svg"
              label="Favoritos"
              onClick={() => {
                setProductMenuOpen(false);
                setLearnMenuOpen(false);
                setSearchOpen(false);
                resolvedFavoritesOpen?.();
              }}
            />
            {resolvedFavoriteCount > 0 && <b>{resolvedFavoriteCount}</b>}
          </span>
          <span className="cart-action">
            <IconButton
              src="2b086.svg"
              label="Carrito"
              onClick={() => {
                setProductMenuOpen(false);
                setLearnMenuOpen(false);
                setSearchOpen(false);
                onCartOpen?.();
              }}
            />
            {cartCount > 0 && (
              <b aria-label={`${cartCount} ${cartCount === 1 ? "unidad" : "unidades"} en el carrito`}>
                {cartCount}
              </b>
            )}
          </span>
        </div>
        <div className="mobile-nav-strip">
          <a
            className="mobile-products-link"
            href="/productos"
            onClick={(event) => {
              setLearnMenuOpen(false);
              setProductMenuOpen(false);
              setSearchOpen(false);
              navigateTo(event, "/productos");
            }}
          >
            Productos
          </a>
          <a
            className="mobile-products-link"
            href="/encuentra-el-ideal"
            onClick={(event) => {
              setLearnMenuOpen(false);
              setProductMenuOpen(false);
              setSearchOpen(false);
              navigateTo(event, "/encuentra-el-ideal");
            }}
          >
            Ideal
          </a>
          <div className="mobile-learn-nav">
            <button
              type="button"
              className="mobile-learn-trigger"
              aria-haspopup="menu"
              aria-expanded={learnMenuOpen}
              onClick={() => {
                setProductMenuOpen(false);
                setSearchOpen(false);
                setLearnMenuOpen((open) => !open);
              }}
            >
              <span>Aprende</span>
              <NavChevron rotated={learnMenuOpen} />
            </button>
            {learnMenuOpen && (
              <div
                className="learn-menu learn-menu-mobile"
                role="menu"
                aria-label="Opciones de Aprende"
              >
                <a
                  role="menuitem"
                  className="learn-option"
                  href="/aprende/videotutoriales"
                  onClick={openVideotutoriales}
                >
                  Videotutoriales
                </a>
                <a
                  role="menuitem"
                  className="learn-option"
                  href="/aprende/blogs"
                  onClick={openBlogs}
                >
                  Blogs
                </a>
              </div>
            )}
          </div>
          <a
            className="mobile-products-link mobile-nosotros-link"
            href="/nosotros"
            onClick={(event) => {
              setLearnMenuOpen(false);
              setProductMenuOpen(false);
              setSearchOpen(false);
              navigateTo(event, "/nosotros");
            }}
          >
            Nosotros
          </a>
          <a
            className="mobile-products-link mobile-ayuda-link"
            href="/ayuda"
            onClick={(event) => {
              setLearnMenuOpen(false);
              setProductMenuOpen(false);
              setSearchOpen(false);
              navigateTo(event, "/ayuda");
            }}
          >
            Ayuda
          </a>
        </div>
      </nav>
    </header>
  );
}

function Hero({ panelRef }: { panelRef: React.RefObject<HTMLElement | null> }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [needsPlay, setNeedsPlay] = useState(false);
  const [videoUnavailable, setVideoUnavailable] = useState(false);
  const [isMobileHero, setIsMobileHero] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 700px)").matches : false,
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 700px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncQueries = () => {
      setIsMobileHero(mobileQuery.matches);
      setPrefersReducedMotion(motionQuery.matches);
    };

    syncQueries();
    mobileQuery.addEventListener("change", syncQueries);
    motionQuery.addEventListener("change", syncQueries);
    return () => {
      mobileQuery.removeEventListener("change", syncQueries);
      motionQuery.removeEventListener("change", syncQueries);
    };
  }, []);

  const videoSrc = isMobileHero ? HERO_MOBILE_VIDEO_SRC : HERO_VIDEO_SRC;
  const posterSrc = isMobileHero ? HERO_MOBILE_POSTER_SRC : `${A}/2289a.png`;
  const showMobileStillFrame =
    isMobileHero && (prefersReducedMotion || needsPlay || videoUnavailable);

  useEffect(() => {
    setVideoUnavailable(false);
    setNeedsPlay(false);

    if (isMobileHero && prefersReducedMotion) {
      videoRef.current?.pause();
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.play().catch(() => setNeedsPlay(true));
  }, [videoSrc, isMobileHero, prefersReducedMotion]);

  const playVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.play().catch(() => setNeedsPlay(true));
  };

  return (
    <section className="hero depth-panel" ref={panelRef} data-video-unavailable={videoUnavailable}>
      {!(isMobileHero && prefersReducedMotion) && (
        <video
          key={videoSrc}
          ref={videoRef}
          className="hero-media"
          autoPlay
          muted
          loop
          playsInline
          preload={isMobileHero ? "auto" : "metadata"}
          poster={posterSrc}
          aria-label={
            isMobileHero
              ? "Gatito y cachorro interactuando en el banner principal"
              : "Perro y gato en el banner principal"
          }
          onCanPlay={() => {
            setVideoUnavailable(false);
            if (isMobileHero && prefersReducedMotion) return;
            const video = videoRef.current;
            if (!video) return;
            video.muted = true;
            video.play().catch(() => setNeedsPlay(true));
          }}
          onError={() => {
            setVideoUnavailable(true);
            setNeedsPlay(false);
          }}
          onPlay={() => setNeedsPlay(false)}
          onPause={() => {
            if (!videoUnavailable && !(isMobileHero && prefersReducedMotion)) {
              setNeedsPlay(true);
            }
          }}
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      )}
      {((!isMobileHero && videoUnavailable) || showMobileStillFrame) && (
        <img
          className="hero-media hero-fallback"
          src={posterSrc}
          alt={
            isMobileHero
              ? "Gatito y cachorro interactuando en el banner principal"
              : "Un perro y un gato juntos"
          }
        />
      )}
      {!isMobileHero && needsPlay && !videoUnavailable && (
        <button
          className="hero-play"
          type="button"
          onClick={playVideo}
          aria-label="Reproducir video"
        >
          <span />
        </button>
      )}
      <div className="hero-copy">
        <div className="eyebrow">
          <img src={`${A}/0850a.svg`} alt="" />
          <span>CUIDAMOS LO QUE AMAS</span>
          <img src={`${A}/1e074.svg`} alt="" />
        </div>
        <h1>
          Todo para el <small>cuidado de tu mascota</small>
        </h1>
        <div className="hero-claim">
          <strong>fácil</strong>
          <b>y</b>
          <strong>seguro</strong>
        </div>
        <div className="hero-actions">
          <a
            className="button button-primary"
            href="/encuentra-el-ideal"
            onClick={(event) => navigateTo(event, "/encuentra-el-ideal")}
          >
            Encuentra el ideal
          </a>
          <a
            className="button button-light"
            href="/productos"
            onClick={(event) => navigateTo(event, "/productos")}
          >
            Explorar productos
          </a>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ children, link }: { children: React.ReactNode; link: string }) {
  return (
    <div className="section-heading">
      <h2 className="reveal-subtitle">
        <img src={`${A}/6e66c.svg`} alt="" />
        {children}
      </h2>
      <a href="#productos">
        {link} <span>→</span>
      </a>
    </div>
  );
}

function CategoryArrowIcon() {
  return (
    <svg viewBox="0 0 18 14" width="15" height="12" fill="none" aria-hidden="true">
      <path
        d="M1.5 7h14.5M10.5 2l5 5-5 5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Discovery({ panelRef }: { panelRef: React.RefObject<HTMLElement | null> }) {
  return (
    <section className="discovery depth-panel" ref={panelRef}>
      <div className="discovery-inner">
        <SectionHeading link="Ver todas las categorías">Explora por categoría</SectionHeading>
        <div className="category-grid">
          {categories.map((category) => (
            <a
              className="category-card"
              href={`/productos/categoria/${category.slug}#catalogo`}
              onClick={(event) =>
                navigateTo(event, `/productos/categoria/${category.slug}#catalogo`)
              }
              style={{ backgroundColor: category.color }}
              key={category.slug}
            >
              <div className="category-card-copy">
                <span className="category-card-title">{category.title}</span>
                <span className="category-card-arrow" aria-hidden="true">
                  <CategoryArrowIcon />
                </span>
              </div>
              <div className="category-card-media">
                <img src={`${A}/${category.image}`} alt="" />
              </div>
            </a>
          ))}
        </div>
        <div className="quiz" id="cuidado">
          <img className="quiz-pets" src={`${A}/071c4.png`} alt="Un perro y un gato" />
          <div className="quiz-copy">
            <h2 className="reveal-subtitle">
              Encuentra el
              <br />
              cuidado ideal
            </h2>
            <p>
              Responde unas preguntas y te recomendaremos los productos más adecuados para tu
              mascota.
            </p>
            <a
              className="button button-primary"
              href="/encuentra-el-ideal"
              onClick={(event) => navigateTo(event, "/encuentra-el-ideal")}
            >
              Empezar ahora <span>→</span>
            </a>
          </div>
          <img className="quiz-board" src={`${A}/e8c7c.png`} alt="Lista de cuidado" />
        </div>
      </div>
    </section>
  );
}

function ProductCard({
  product,
  className = "",
  isFavorite = false,
  onAdd,
  onToggleFavorite,
  onDetails,
}: {
  product: Product;
  className?: string;
  isFavorite?: boolean;
  onAdd?: (product: Product) => void;
  onToggleFavorite?: (product: Product) => void;
  onDetails?: (product: Product) => void;
}) {
  const [justAdded, setJustAdded] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const canOpenSheet = Boolean(onDetails || product.hasDetailSheet);

  const openProduct = () => {
    if (onDetails) {
      onDetails(product);
      return;
    }
    if (product.hasDetailSheet) {
      navigateToPath(`/productos/${product.id}`);
    }
  };

  const handleCardClick = (event: React.MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button, a")) return;
    openProduct();
  };

  const handleCardKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openProduct();
    }
  };

  const handleFavoriteClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onToggleFavorite?.(product);
  };

  const handleCartClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onAdd?.(product);
    setJustAdded(true);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article
      className={`product-card ${className}${canOpenSheet ? " is-clickable" : ""}`}
      data-product-id={product.id}
      role={canOpenSheet ? "link" : undefined}
      tabIndex={canOpenSheet ? 0 : undefined}
      onClick={canOpenSheet ? handleCardClick : undefined}
      onKeyDown={canOpenSheet ? handleCardKeyDown : undefined}
    >
      <div className="product-image">
        <img src={`${A}/${product.image}`} alt={product.name} />
        <button
          type="button"
          className={`product-fav-btn${isFavorite ? " is-favorite" : ""}`}
          aria-label={
            isFavorite
              ? `Quitar ${product.name} de favoritos`
              : `Añadir ${product.name} a favoritos`
          }
          aria-pressed={isFavorite}
          onClick={handleFavoriteClick}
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
      </div>
      <div className="product-info">
        <div className="tags">
          {product.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="rating">
          {product.ratingImages ? (
            <span className="rating-stars" aria-label="Valoración por estrellas">
              {product.ratingImages.map((image, index) => (
                <img src={`${A}/${image}`} alt="" key={`${image}-${index}`} />
              ))}
            </span>
          ) : (
            <img
              src={`${A}/${product.ratingAsset ?? "945b6.svg"}`}
              alt="Valoración por estrellas"
            />
          )}
          {product.rating}
        </div>
        <strong>{product.price}</strong>
        <button
          className={`details${justAdded ? " is-added" : ""}`}
          type="button"
          aria-label={`Agregar ${product.name} al carrito`}
          onClick={handleCartClick}
        >
          <img src={`${A}/4bd98.svg`} alt="" />
          <span>{justAdded ? "Agregado ✓" : "Agregar al carrito"}</span>
        </button>
      </div>
    </article>
  );
}

const FEATURED_TUTORIAL_ID = "shampoo-neutro";
const featuredTutorialPoster = getProductVideoPosterUrl(
  productTutorialsById[FEATURED_TUTORIAL_ID].mp4Filename,
);

function FeatureArrowIcon() {
  return (
    <svg
      className="feature-btn-arrow"
      viewBox="0 0 18 14"
      width="15"
      height="12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1 7h15M11 2l5 5-5 5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FeatureCard({
  className,
  lines,
  highlightPrefix,
  highlight,
  description = "Explora el envase, conoce sus ingredientes y entiende su uso.",
  href,
  imageSrc,
  imageAlt = "",
}: {
  className: string;
  lines: string[];
  highlightPrefix?: string;
  highlight: string;
  description?: string;
  href: string;
  imageSrc: string;
  imageAlt?: string;
}) {
  return (
    <article className={`feature-card ${className}`}>
      <div className="feature-card-copy">
        <h3>
          {lines.map((line) => (
            <span className="feature-title-line" key={line}>
              {line}
            </span>
          ))}
          <span className="feature-title-line feature-title-pill-line">
            {highlightPrefix ? `${highlightPrefix} ` : null}
            <mark>{highlight}</mark>
          </span>
        </h3>
        <p>{description}</p>
        <a
          className="feature-card-btn"
          href={href}
          onClick={(event) => navigateTo(event, href)}
        >
          <span>Ver ejemplo</span>
          <FeatureArrowIcon />
        </a>
      </div>
      <div className="feature-card-media">
        <img src={imageSrc} alt={imageAlt} referrerPolicy="no-referrer" />
      </div>
    </article>
  );
}

function Showcase({
  favoriteIds = [],
  onAddToCart,
  onToggleFavorite,
}: {
  favoriteIds?: string[];
  onAddToCart?: (product: Product) => void;
  onToggleFavorite?: (product: Product) => void;
}) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const indexRef = useRef(0);
  const visibleCountRef = useRef(4);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(4);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const measure = () => {
      if (window.innerWidth <= 700) {
        carousel.scrollLeft = 0;
        updateCarouselCurve(carousel);
        return;
      }
      const card = carousel.querySelector<HTMLElement>(".product-card");
      if (!card) return;
      const gap = Number.parseFloat(getComputedStyle(carousel).columnGap || "0");
      const count = 4;
      const nextIndex = Math.min(indexRef.current, products.length - count);
      visibleCountRef.current = count;
      indexRef.current = nextIndex;
      setVisibleCount(count);
      setCurrentIndex(nextIndex);
      carousel.scrollLeft = nextIndex * (card.offsetWidth + gap);
      updateCarouselCurve(carousel);
    };

    const handleScroll = () => updateCarouselCurve(carousel);
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(carousel);
    Array.from(carousel.children).forEach((child) => resizeObserver.observe(child));
    const frame = window.requestAnimationFrame(measure);
    const timer = window.setTimeout(measure, 300);
    document.fonts.ready.then(measure);
    carousel.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", measure);

    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(animationRef.current);
      window.clearTimeout(timer);
      resizeObserver.disconnect();
      carousel.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", measure);
    };
  }, []);

  const moveCarousel = (direction: -1 | 1) => {
    const carousel = carouselRef.current;
    const card = carousel?.querySelector<HTMLElement>(".product-card");
    if (!carousel || !card || animationRef.current) return;

    const count = visibleCountRef.current;
    const targetIndex = Math.max(
      0,
      Math.min(products.length - count, indexRef.current + direction * count),
    );
    if (targetIndex === indexRef.current) return;

    const gap = Number.parseFloat(getComputedStyle(carousel).columnGap || "0");
    const start = carousel.scrollLeft;
    const target = targetIndex * (card.offsetWidth + gap);
    const startedAt = performance.now();
    const duration = 850;

    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 0.5 - Math.cos(Math.PI * progress) / 2;
      carousel.scrollLeft = start + (target - start) * eased;
      updateCarouselCurve(carousel);

      if (progress < 1) {
        animationRef.current = window.requestAnimationFrame(animate);
        return;
      }

      carousel.scrollLeft = target;
      animationRef.current = 0;
      indexRef.current = targetIndex;
      setCurrentIndex(targetIndex);
      updateCarouselCurve(carousel);
    };

    animationRef.current = window.requestAnimationFrame(animate);
  };

  return (
    <section className="showcase" id="productos">
      <div className="showcase-inner">
        <SectionHeading link="Ver todos los productos">Productos destacados</SectionHeading>
        <div className="carousel-shell">
          <button
            className="carousel-arrow carousel-arrow-left"
            type="button"
            onClick={() => moveCarousel(-1)}
            disabled={currentIndex === 0}
            aria-label="Producto anterior"
          >
            <img src={`${A}/9ff92.svg`} alt="" />
          </button>
          <div className="products" ref={carouselRef}>
            {products.map((product) => (
              <ProductCard
                product={product}
                key={product.id}
                isFavorite={favoriteIds.includes(product.id)}
                onAdd={onAddToCart}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
          <button
            className="carousel-arrow carousel-arrow-right"
            type="button"
            onClick={() => moveCarousel(1)}
            disabled={currentIndex >= products.length - visibleCount}
            aria-label="Producto siguiente"
          >
            <img src={`${A}/e16b2.svg`} alt="" />
          </button>
        </div>
        <div className="feature-grid" id="aprende">
          <FeatureCard
            className="feature-blue"
            lines={["Descubre su"]}
            highlightPrefix="etiqueta en"
            highlight="3D"
            href="/productos/ecaklin-limpieza/3d"
            imageSrc={`${A}/5cc0c.png`}
            imageAlt="Vista 3D interactiva de Ecaklin limpieza para perros"
          />
          <FeatureCard
            className="feature-pink"
            lines={["Aprende a", "cuidarlo con"]}
            highlightPrefix="nuestros"
            highlight="tutoriales"
            href={`/aprende/videotutoriales/${FEATURED_TUTORIAL_ID}`}
            imageSrc={featuredTutorialPoster}
            imageAlt="Portada del videotutorial de baño y cuidado para mascota"
          />
        </div>
        <div className="why" id="nosotros">
          <h2 className="reveal-subtitle">
            <img src={`${A}/6e66c.svg`} alt="" />
            ¿Por qué elegir
            <br />
            ApuraPet?
          </h2>
          <div className="reason">
            <img src={`${A}/deb14.svg`} alt="" />
            <span>
              <strong>Confianza en el cuidado</strong>Contenido con respaldo veterinario
            </span>
          </div>
          <div className="reason">
            <img src={`${A}/91987.svg`} alt="" />
            <span>
              <strong>Información clara</strong>Conoce ingredientes, uso y beneficios.
            </span>
          </div>
          <div className="reason">
            <img src={`${A}/3eec7.svg`} alt="" />
            <span>
              <strong>Experiencia completa</strong>Compra, aprende y cuida en un solo lugar.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer({ showNewsletter = true }: { showNewsletter?: boolean }) {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState<{
    kind: "ok" | "info" | "error";
    text: string;
  } | null>(null);
  const newsletterLockRef = useRef(false);

  const handleNewsletterSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newsletterLockRef.current || newsletterSubmitting || newsletterSubscribed) return;

    const cleanEmail = newsletterEmail.trim();
    if (!isValidEmail(cleanEmail)) {
      setNewsletterSubscribed(false);
      setNewsletterStatus({
        kind: "error",
        text: "Ingresa un correo electrónico válido.",
      });
      return;
    }

    newsletterLockRef.current = true;
    setNewsletterSubmitting(true);
    setNewsletterStatus(null);
    try {
      const res = await subscribeNewsletter(cleanEmail, "footer", true);
      if (res.alreadySubscribed) {
        setNewsletterSubscribed(true);
        setNewsletterStatus({
          kind: "info",
          text: res.message || "Este correo ya está suscrito a nuestras novedades y promociones.",
        });
      } else if (res.saved) {
        setNewsletterSubscribed(true);
        setNewsletterEmail("");
        setNewsletterStatus({
          kind: "ok",
          text: "¡Gracias por suscribirte!",
        });
      } else {
        setNewsletterSubscribed(false);
        setNewsletterStatus({
          kind: "error",
          text: res.message || "No pudimos guardar tu suscripción. Intenta nuevamente.",
        });
      }
    } finally {
      newsletterLockRef.current = false;
      setNewsletterSubmitting(false);
    }
  };

  return (
    <>
      {showNewsletter && (
        <section className="newsletter">
          <div className="newsletter-shapes" aria-hidden="true">
            <img className="shape-orange" src={`${A}/c3a50.svg`} alt="" />
            <img className="shape-blue-left" src={`${A}/f37ff.svg`} alt="" />
            <img className="shape-blue-right" src={`${A}/dd431.svg`} alt="" />
          </div>
          <div className="mail-art">
            <img src={`${A}/newsletter-mail.svg`} alt="" />
          </div>
          <div>
            <h2 className="reveal-subtitle">
              Recibe consejos y<br />
              novedades para tu mascota
            </h2>
            <p>Tips de cuidado, lanzamientos y promociones exclusivos.</p>
          </div>
          <div className="newsletter-form-wrap">
            <form
              className={newsletterStatus?.kind === "error" ? "is-invalid" : undefined}
              onSubmit={handleNewsletterSubmit}
              noValidate
            >
              <img src={`${A}/616b2.svg`} alt="" />
              <input
                type="email"
                aria-label="Correo electrónico"
                aria-invalid={newsletterStatus?.kind === "error" || undefined}
                aria-describedby={newsletterStatus ? "newsletter-feedback-msg" : undefined}
                placeholder={newsletterSubscribed ? "¡Gracias! Ya estás suscrito" : "Ingresa tu correo"}
                value={newsletterEmail}
                onChange={(event) => {
                  setNewsletterEmail(event.target.value);
                  if (newsletterSubscribed) setNewsletterSubscribed(false);
                  if (newsletterStatus) setNewsletterStatus(null);
                }}
                required
              />
              <button type="submit" disabled={newsletterSubmitting}>
                {newsletterSubmitting
                  ? "Enviando..."
                  : newsletterSubscribed
                    ? "Suscrito ✓"
                    : "Suscribirme →"}
              </button>
            </form>
            {newsletterStatus && (
              <p
                id="newsletter-feedback-msg"
                className={`newsletter-feedback is-${newsletterStatus.kind}`}
                role={newsletterStatus.kind === "error" ? "alert" : "status"}
              >
                {newsletterStatus.text}
              </p>
            )}
          </div>
        </section>
      )}
      <footer className="footer" id="ayuda">
        <div className="footer-main">
          <div className="footer-brand">
            <img src={`${A}/c1f43.svg`} alt="ApuraPet" />
            <p>Tu plataforma de confianza para el cuidado e higiene de perros y gatos.</p>
            <div className="footer-social-links">
              <a
                href="https://www.instagram.com/apurapet/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <img src={`${A}/76c5e.svg`} alt="" />
              </a>
              <a
                href="https://www.tiktok.com/@apurapet"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
              >
                <img src={`${A}/f830b.svg`} alt="" />
              </a>
              <a
                href="https://www.facebook.com/apurapetshop/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                <img src={`${A}/23454.svg`} alt="" />
              </a>
            </div>
          </div>
          <div className="footer-links">
            <div>
              <strong>Productos</strong>
              <a href="/productos#catalogo" onClick={(e) => navigateTo(e, "/productos#catalogo")}>
                Catálogo general
              </a>
              <a
                href="/productos/categoria/higiene-y-bano#catalogo"
                onClick={(e) => navigateTo(e, "/productos/categoria/higiene-y-bano#catalogo")}
              >
                Higiene y baño
              </a>
              <a
                href="/productos/categoria/cuidado-del-pelaje#catalogo"
                onClick={(e) => navigateTo(e, "/productos/categoria/cuidado-del-pelaje#catalogo")}
              >
                Cuidado del pelaje
              </a>
              <a
                href="/productos/categoria/cuidado-especial#catalogo"
                onClick={(e) => navigateTo(e, "/productos/categoria/cuidado-especial#catalogo")}
              >
                Cuidado especial
              </a>
            </div>
            <div>
              <strong>Aprende</strong>
              <a
                href="/aprende/videotutoriales"
                onClick={(e) => navigateTo(e, "/aprende/videotutoriales")}
              >
                Videotutoriales
              </a>
              <a href="/aprende/blogs" onClick={(e) => navigateTo(e, "/aprende/blogs")}>
                Blogs y guías
              </a>
              <a href="/encuentra-el-ideal" onClick={(e) => navigateTo(e, "/encuentra-el-ideal")}>
                Encuentra el ideal
              </a>
            </div>
            <div>
              <strong>Nosotros</strong>
              <a href="/nosotros" onClick={(e) => navigateTo(e, "/nosotros")}>
                Nuestra historia
              </a>
              <a href="/nosotros" onClick={(e) => navigateTo(e, "/nosotros")}>
                Compromiso
              </a>
              <a href="/nosotros" onClick={(e) => navigateTo(e, "/nosotros")}>
                Equipo y chat
              </a>
            </div>
            <div>
              <strong>Ayuda</strong>
              <a href="/ayuda" onClick={(e) => navigateTo(e, "/ayuda")}>
                Centro de Ayuda
              </a>
              <a href="/ayuda#preguntas-frecuentes" onClick={(e) => navigateTo(e, "/ayuda#preguntas-frecuentes")}>
                Preguntas frecuentes
              </a>
              <a
                href="/ayuda?categoria=envios-devoluciones"
                onClick={(e) => navigateTo(e, "/ayuda?categoria=envios-devoluciones")}
              >
                Envíos y devoluciones
              </a>
              <a
                href="/ayuda?documento=privacidad"
                onClick={(e) => navigateTo(e, "/ayuda?documento=privacidad")}
              >
                Política de privacidad
              </a>
              <a
                href="/ayuda?documento=terminos"
                onClick={(e) => navigateTo(e, "/ayuda?documento=terminos")}
              >
                Términos y condiciones
              </a>
              <a
                href="/ayuda?documento=cookies"
                onClick={(e) => navigateTo(e, "/ayuda?documento=cookies")}
              >
                Política de cookies
              </a>
            </div>
          </div>
        </div>
        <div className="copyright">
          © 2026 ApuraPet. Todos los derechos reservados.
          <span>Cuidar a tu mascota también es conocerla mejor.</span>
        </div>
      </footer>
    </>
  );
}

function ProductsHero({ panelRef }: { panelRef: React.RefObject<HTMLElement | null> }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [needsPlay, setNeedsPlay] = useState(false);
  const [videoUnavailable, setVideoUnavailable] = useState(false);
  const [isMobileHero, setIsMobileHero] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 700px)").matches : false,
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 700px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncQueries = () => {
      setIsMobileHero(mobileQuery.matches);
      setPrefersReducedMotion(motionQuery.matches);
    };

    syncQueries();
    mobileQuery.addEventListener("change", syncQueries);
    motionQuery.addEventListener("change", syncQueries);
    return () => {
      mobileQuery.removeEventListener("change", syncQueries);
      motionQuery.removeEventListener("change", syncQueries);
    };
  }, []);

  const videoSrc = isMobileHero ? PRODUCTS_MOBILE_VIDEO_SRC : PRODUCTS_HERO_VIDEO_SRC;
  const posterSrc = isMobileHero
    ? PRODUCTS_MOBILE_POSTER_SRC
    : `${A}/apurapet-products-hero-poster.jpg`;
  const showMobileStillFrame =
    isMobileHero && (prefersReducedMotion || needsPlay || videoUnavailable);

  useEffect(() => {
    setVideoUnavailable(false);
    setNeedsPlay(false);

    if (isMobileHero && prefersReducedMotion) {
      videoRef.current?.pause();
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.play().catch(() => setNeedsPlay(true));
  }, [videoSrc, isMobileHero, prefersReducedMotion]);

  return (
    <section className="products-hero depth-panel" ref={panelRef}>
      {!(isMobileHero && prefersReducedMotion) && (
        <video
          key={videoSrc}
          ref={videoRef}
          className="products-hero-media"
          autoPlay
          muted
          loop
          playsInline
          preload={isMobileHero ? "auto" : "metadata"}
          poster={posterSrc}
          aria-label={
            isMobileHero
              ? "Loro asomándose en el banner de productos"
              : "Mascotas en el banner de productos"
          }
          onCanPlay={() => {
            setVideoUnavailable(false);
            if (isMobileHero && prefersReducedMotion) return;
            const video = videoRef.current;
            if (!video) return;
            video.muted = true;
            video.play().catch(() => setNeedsPlay(true));
          }}
          onPlay={() => setNeedsPlay(false)}
          onPause={() => {
            if (!videoUnavailable && !(isMobileHero && prefersReducedMotion)) {
              setNeedsPlay(true);
            }
          }}
          onError={() => {
            setVideoUnavailable(true);
            setNeedsPlay(false);
          }}
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      )}
      {((!isMobileHero && videoUnavailable) || showMobileStillFrame) && (
        <img
          className="products-hero-media products-hero-fallback"
          src={posterSrc}
          alt={
            isMobileHero
              ? "Loro asomándose en el banner de productos"
              : "Mascotas en el banner de productos"
          }
        />
      )}
      <div className="products-hero-shade" />
      <div className="products-hero-copy">
        <h1>
          Todo lo que necesitan para <mark>estar bien.</mark>
        </h1>
        <div>
          <a className="button button-light" href="#catalogo">
            Explorar productos
          </a>
          <a
            className="button button-primary"
            href="/encuentra-el-ideal"
            onClick={(event) => navigateTo(event, "/encuentra-el-ideal")}
          >
            Encuentra el ideal
          </a>
        </div>
      </div>
      {!isMobileHero && needsPlay && !videoUnavailable && (
        <button
          className="hero-play"
          type="button"
          aria-label="Reproducir video de productos"
          onClick={() => videoRef.current?.play().catch(() => setNeedsPlay(true))}
        >
          <span />
        </button>
      )}
    </section>
  );
}

const productCategories: {
  title: string;
  slug: CatalogCategorySlug;
  text: string;
  image: string;
  color: string;
}[] = [
  {
    title: "Higiene y baño",
    slug: "higiene-y-bano",
    text: "Burbujas y frescura que protegen su piel.",
    image: "50ba3.png",
    color: "#d6edff",
  },
  {
    title: "Cuidado del pelaje",
    slug: "cuidado-del-pelaje",
    text: "Un pelaje sano, siempre brillante",
    image: "069e3.png",
    color: "#fdd8a8",
  },
  {
    title: "Cuidado especial",
    slug: "cuidado-especial",
    text: "Para esos momentos que lo requieren",
    image: "6c285.png",
    color: "#fed2ca",
  },
  {
    title: "Bienestar diario",
    slug: "bienestar-diario",
    text: "Pequeños hábitos, grandes cambios",
    image: "b1e92.png",
    color: "#daefe0",
  },
];

type PetFact = {
  slug: CatalogSpeciesSlug;
  name: string;
  image: string;
  icon: string;
  factArt: string;
  color: string;
  tint: string;
};

function PetFactCard({
  pet,
  isActive = false,
  onSelectPet,
}: {
  pet: PetFact;
  isActive?: boolean;
  onSelectPet: (slug: CatalogSpeciesSlug) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const open = hovered || expanded;
  const factId = `pet-fact-${pet.name.toLocaleLowerCase()}`;
  const targetHref = `/productos?mascota=${pet.slug}#catalogo`;
  const toggleExpanded = () => {
    if (expanded) setHovered(false);
    setExpanded(!expanded);
  };

  return (
    <article
      className={`pet-card-zone${open ? " is-fact-open" : ""}`}
      style={{ color: pet.color }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <a
        className="pet-select"
        href={targetHref}
        aria-label={`Ver productos para ${pet.name}`}
        aria-current={isActive ? "true" : undefined}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onSelectPet(pet.slug);
        }}
      >
        <img className="pet-image" src={`${A}/${pet.image}`} alt={pet.name} />
        <span style={{ backgroundColor: pet.tint, borderColor: pet.color }}>
          <img src={`${A}/${pet.icon}`} alt="" />
          {pet.name}
        </span>
      </a>
      <button
        className="pet-fact-toggle"
        type="button"
        aria-expanded={open}
        aria-controls={factId}
        onClick={toggleExpanded}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          toggleExpanded();
        }}
      >
        ¿Sabías que?
      </button>
      <div className="pet-fact-slot">
        <div className="pet-fact" id={factId} aria-hidden={!open}>
          <img src={`${A}/${pet.factArt}`} alt="" />
          <p>Tus perros pueden identificar tu voz entre muchas otras.</p>
        </div>
      </div>
    </article>
  );
}

function PetPicker({
  panelRef,
  activeSpeciesSlug = null,
  onSelectPet,
}: {
  panelRef: React.RefObject<HTMLElement | null>;
  activeSpeciesSlug?: CatalogSpeciesSlug | null;
  onSelectPet: (slug: CatalogSpeciesSlug) => void;
}) {
  const pets: PetFact[] = [
    {
      slug: "perro",
      name: "Perro",
      image: "fff8d.png",
      icon: "bf636.svg",
      factArt: "839e6.svg",
      color: "#f0440d",
      tint: "#ffded3",
    },
    {
      slug: "gato",
      name: "Gato",
      image: "76c0f.png",
      icon: "cc31f.svg",
      factArt: "dd8e6.svg",
      color: "#2a92d1",
      tint: "#d6edff",
    },
    {
      slug: "exotico",
      name: "Exótico",
      image: "4a9b4.png",
      icon: "7e354.svg",
      factArt: "bd7d1.svg",
      color: "#165d42",
      tint: "#bee8d8",
    },
  ];

  return (
    <section className="pet-picker products-depth-panel depth-panel" id="mascotas" ref={panelRef}>
      <div className="products-section-intro">
        <h2 className="reveal-subtitle">
          <img src={`${A}/6e66c.svg`} alt="" />
          ¿A quién vamos a consentir hoy?
        </h2>
        <p>Elige una mascota, explora sus productos, tips y curiosidades.</p>
      </div>
      <div className="pet-grid">
        {pets.map((pet) => (
          <PetFactCard
            pet={pet}
            key={pet.name}
            isActive={activeSpeciesSlug === pet.slug}
            onSelectPet={onSelectPet}
          />
        ))}
      </div>
    </section>
  );
}

function CareTitle() {
  let letterIndex = 0;

  return (
    <h2 className="care-title" aria-label="Cada cuidado cuenta">
      {["Cada", "cuidado", "cuenta"].map((line) => (
        <span className="care-line" aria-hidden="true" key={line}>
          {Array.from(line).map((letter) => {
            const delay = letterIndex++ * 18;
            return (
              <span
                className="care-letter"
                style={{ "--letter-delay": `${delay}ms` } as React.CSSProperties}
                key={`${letter}-${delay}`}
              >
                {letter}
              </span>
            );
          })}
        </span>
      ))}
    </h2>
  );
}

function ProductsCategories({
  panelRef,
  onSelectCategory,
}: {
  panelRef: React.RefObject<HTMLElement | null>;
  onSelectCategory: (slug: CatalogCategorySlug | null) => void;
}) {
  return (
    <section
      className="products-categories products-depth-panel depth-panel"
      id="categorias"
      ref={panelRef}
    >
      <div className="products-category-copy">
        <CareTitle />
        <p>Encuentra todo lo que tu mascota necesita organizado por categoría.</p>
        <a
          className="button button-primary"
          href="/productos#catalogo"
          onClick={(event) => {
            event.preventDefault();
            onSelectCategory(null);
          }}
        >
          Ver todas las categorías <span>→</span>
        </a>
      </div>
      <div className="products-category-grid">
        {productCategories.map((category) => (
          <a
            className="product-category-card"
            href={`/productos/categoria/${category.slug}#catalogo`}
            onClick={(event) => {
              event.preventDefault();
              onSelectCategory(category.slug);
            }}
            style={{ backgroundColor: category.color }}
            key={category.title}
          >
            <img src={`${A}/${category.image}`} alt="" />
            <div>
              <h3>{category.title}</h3>
              <p>{category.text}</p>
              <span>→</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

const CATALOG_FORMAT_OPTIONS: CatalogFormatOption[] = [
  "Spray",
  "Pañitos",
  "Crema",
  "Shampoo",
  "Gel",
  "Espuma",
  "Solución",
  "Suplemento",
  "Alimento",
  "Snack",
];

const CATALOG_LIFE_STAGE_OPTIONS: CatalogLifeStageOption[] = ["Cachorro", "Adulto", "Senior"];

const CATALOG_NEED_OPTIONS: CatalogNeedOption[] = [
  "Higiene",
  "Pelaje",
  "Cuidado especial",
  "Bienestar",
];

const CATALOG_BRAND_OPTIONS: CatalogBrandOption[] = [
  "Ecaklin",
  "Ecaderm",
  "Ecaótic",
  "Applaws",
  "Inaba",
  "Vetoquinol",
  "Petmedica",
  "Ricocan",
  "De Patas",
];

type CatalogSortOption = "relevantes" | "menor-precio" | "mayor-precio" | "mejor-valorados";

function parseCatalogPrice(priceText: string): number {
  const numeric = Number.parseFloat(priceText.replace(/[^0-9.,]/g, "").replace(",", "."));
  return Number.isFinite(numeric) ? numeric : 0;
}

function parseCatalogRating(ratingText: string): { score: number; reviews: number } {
  const scoreMatch = ratingText.match(/(\d+(?:[.,]\d+)?)/);
  const reviewsMatch = ratingText.match(/\((\d+)\)/);
  return {
    score: scoreMatch ? Number.parseFloat(scoreMatch[1].replace(",", ".")) : 0,
    reviews: reviewsMatch ? Number.parseInt(reviewsMatch[1], 10) : 0,
  };
}

function Filters({
  selectedFormats,
  selectedLifeStages,
  selectedNeeds,
  selectedBrands,
  activeFilterCount,
  hasActiveFilters,
  mobileOpen,
  onToggleFormat,
  onToggleLifeStage,
  onToggleNeed,
  onToggleBrand,
  onClearFilters,
  onApplyFilters,
}: {
  selectedFormats: CatalogFormatOption[];
  selectedLifeStages: CatalogLifeStageOption[];
  selectedNeeds: CatalogNeedOption[];
  selectedBrands: CatalogBrandOption[];
  activeFilterCount: number;
  hasActiveFilters: boolean;
  mobileOpen: boolean;
  onToggleFormat: (format: CatalogFormatOption) => void;
  onToggleLifeStage: (stage: CatalogLifeStageOption) => void;
  onToggleNeed: (need: CatalogNeedOption) => void;
  onToggleBrand: (brand: CatalogBrandOption) => void;
  onClearFilters: () => void;
  onApplyFilters: () => void;
}) {
  return (
    <aside
      className={`catalog-filters${mobileOpen ? " is-mobile-open" : ""}`}
      id="catalog-filters-panel"
      aria-label="Filtros del catálogo"
    >
      <div>
        <strong>
          Filtros
          {activeFilterCount > 0 && (
            <span className="catalog-filter-count-pill">{activeFilterCount}</span>
          )}
        </strong>
        <button
          type="button"
          className={`catalog-clear-btn${hasActiveFilters ? " is-active" : ""}`}
          onClick={onClearFilters}
        >
          Limpiar filtros
        </button>
      </div>

      <fieldset>
        <legend>Formato</legend>
        {CATALOG_FORMAT_OPTIONS.map((item) => (
          <label key={item} className="catalog-filter-option">
            <input
              type="checkbox"
              checked={selectedFormats.includes(item)}
              onChange={() => onToggleFormat(item)}
            />
            <span>{item}</span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Etapa de vida</legend>
        {CATALOG_LIFE_STAGE_OPTIONS.map((item) => (
          <label key={item} className="catalog-filter-option">
            <input
              type="checkbox"
              checked={selectedLifeStages.includes(item)}
              onChange={() => onToggleLifeStage(item)}
            />
            <span>{item}</span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Necesidad</legend>
        {CATALOG_NEED_OPTIONS.map((item) => (
          <label key={item} className="catalog-filter-option">
            <input
              type="checkbox"
              checked={selectedNeeds.includes(item)}
              onChange={() => onToggleNeed(item)}
            />
            <span>{item}</span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Marca</legend>
        {CATALOG_BRAND_OPTIONS.map((item) => (
          <label key={item} className="catalog-filter-option">
            <input
              type="checkbox"
              checked={selectedBrands.includes(item)}
              onChange={() => onToggleBrand(item)}
            />
            <span>{item}</span>
          </label>
        ))}
      </fieldset>

      <div className="catalog-filters-footer">
        <button
          type="button"
          className="catalog-filter-clear-footer"
          onClick={onClearFilters}
          disabled={!hasActiveFilters}
        >
          Limpiar filtros
        </button>
        <button type="button" className="catalog-filter-apply-btn" onClick={onApplyFilters}>
          Aplicar{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
        </button>
      </div>
    </aside>
  );
}

function toggleListValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function ProductsCatalog({
  panelRef,
  activeCategorySlug = null,
  activeSpeciesSlug = null,
  activeSearchQuery = "",
  activeBrandParam = "",
  onClearAll,
  favoriteIds = [],
  onAddToCart,
  onToggleFavorite,
}: {
  panelRef: React.RefObject<HTMLElement | null>;
  activeCategorySlug?: CatalogCategorySlug | null;
  activeSpeciesSlug?: CatalogSpeciesSlug | null;
  activeSearchQuery?: string;
  activeBrandParam?: string;
  onClearAll?: () => void;
  favoriteIds?: string[];
  onAddToCart?: (product: Product) => void;
  onToggleFavorite?: (product: Product) => void;
}) {
  const initialBrand = resolveBrandFilterFromParam(activeBrandParam);
  const [selectedFormats, setSelectedFormats] = useState<CatalogFormatOption[]>([]);
  const [selectedLifeStages, setSelectedLifeStages] = useState<CatalogLifeStageOption[]>([]);
  const [selectedNeeds, setSelectedNeeds] = useState<CatalogNeedOption[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<CatalogBrandOption[]>(() =>
    initialBrand ? [initialBrand] : [],
  );
  const [sortBy, setSortBy] = useState<CatalogSortOption>("relevantes");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeCategoryInfo = activeCategorySlug
    ? CATALOG_CATEGORIES.find((cat) => cat.slug === activeCategorySlug) ?? null
    : null;

  const activeSpeciesInfo = activeSpeciesSlug
    ? CATALOG_SPECIES.find((sp) => sp.slug === activeSpeciesSlug) ?? null
    : null;

  const trimmedSearchQuery = activeSearchQuery.trim();

  const categoryProducts = activeCategorySlug
    ? products.filter((product) =>
        catalogFilterMetadataById[product.id]?.categories.includes(activeCategorySlug),
      )
    : products;

  const speciesScopedProducts = activeSpeciesSlug
    ? categoryProducts.filter((product) =>
        catalogFilterMetadataById[product.id]?.species.includes(activeSpeciesSlug),
      )
    : categoryProducts;

  const filteredProducts = speciesScopedProducts.filter((product) => {
    if (trimmedSearchQuery && !matchesCatalogSearch(product, trimmedSearchQuery)) {
      return false;
    }
    const meta = catalogFilterMetadataById[product.id];
    if (!meta) return false;
    if (
      selectedFormats.length > 0 &&
      !meta.formats.some((format) => selectedFormats.includes(format))
    ) {
      return false;
    }
    if (
      selectedLifeStages.length > 0 &&
      !meta.lifeStages.some((stage) => selectedLifeStages.includes(stage))
    ) {
      return false;
    }
    if (selectedNeeds.length > 0 && !meta.needs.some((need) => selectedNeeds.includes(need))) {
      return false;
    }
    if (selectedBrands.length > 0 && !selectedBrands.includes(meta.brand)) {
      return false;
    }
    return true;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "menor-precio") {
      return parseCatalogPrice(a.price) - parseCatalogPrice(b.price);
    }
    if (sortBy === "mayor-precio") {
      return parseCatalogPrice(b.price) - parseCatalogPrice(a.price);
    }
    if (sortBy === "mejor-valorados") {
      const ra = parseCatalogRating(a.rating);
      const rb = parseCatalogRating(b.rating);
      if (rb.score !== ra.score) return rb.score - ra.score;
      return rb.reviews - ra.reviews;
    }
    return 0;
  });

  const activeFilterCount =
    selectedFormats.length +
    selectedLifeStages.length +
    selectedNeeds.length +
    selectedBrands.length;
  const hasActiveFilters = activeFilterCount > 0;

  const clearFilters = () => {
    setSelectedFormats([]);
    setSelectedLifeStages([]);
    setSelectedNeeds([]);
    setSelectedBrands([]);
  };

  const resetCatalogScope = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    clearFilters();
    if (onClearAll) {
      onClearAll();
    } else {
      navigateToPath("/productos#catalogo");
    }
  };

  const rows: Product[][] = [];
  for (let i = 0; i < sortedProducts.length; i += 4) {
    rows.push(sortedProducts.slice(i, i + 4));
  }

  const resultsSignature = `${activeCategorySlug ?? "all"}|${activeSpeciesSlug ?? "all"}|${trimmedSearchQuery}|${activeBrandParam}|${sortBy}|${sortedProducts
    .map((p) => p.id)
    .join(",")}`;

  useEffect(() => {
    const container = panelRef.current;
    if (!container) return;
    const assembleVisible = () => {
      const triggerLine = window.innerHeight * 0.95;
      container.querySelectorAll<HTMLElement>(".puzzle-row:not(.is-assembled)").forEach((row) => {
        const rect = row.getBoundingClientRect();
        if (
          activeCategorySlug ||
          activeSpeciesSlug ||
          activeBrandParam ||
          hasActiveFilters ||
          trimmedSearchQuery.length > 0 ||
          (rect.top < triggerLine && rect.bottom > 0)
        ) {
          row.classList.add("is-assembled");
        }
      });
      container
        .querySelectorAll<HTMLElement>(".reveal-subtitle:not(.is-revealed)")
        .forEach((node) => {
          const rect = node.getBoundingClientRect();
          if (rect.top < triggerLine && rect.bottom > 0) node.classList.add("is-revealed");
        });
    };
    const frame = window.requestAnimationFrame(assembleVisible);
    return () => window.cancelAnimationFrame(frame);
  }, [
    panelRef,
    resultsSignature,
    activeCategorySlug,
    activeSpeciesSlug,
    activeBrandParam,
    hasActiveFilters,
    trimmedSearchQuery,
  ]);

  const activeScopeItems: { label: string; value: string }[] = [];
  if (activeSpeciesInfo) {
    activeScopeItems.push({ label: "Mascota", value: activeSpeciesInfo.label });
  }
  if (activeCategoryInfo) {
    activeScopeItems.push({ label: "Categoría", value: activeCategoryInfo.label });
  }
  if (activeBrandParam) {
    activeScopeItems.push({ label: "Marca", value: activeBrandParam });
  }
  if (trimmedSearchQuery) {
    activeScopeItems.push({ label: "Búsqueda", value: `«${trimmedSearchQuery}»` });
  }

  const headingTitle = trimmedSearchQuery
    ? `Resultados para «${trimmedSearchQuery}»`
    : activeBrandParam
      ? `Productos ${activeBrandParam}`
      : activeCategoryInfo && activeSpeciesInfo
        ? `${activeCategoryInfo.label} · ${activeSpeciesInfo.label}`
        : activeCategoryInfo
          ? activeCategoryInfo.label
          : activeSpeciesInfo
            ? activeSpeciesInfo.heading
            : "Productos para tus mascotas";

  const emptyMessage = activeSpeciesInfo
    ? hasActiveFilters
      ? `No encontramos productos para ${activeSpeciesInfo.label.toLowerCase()} con estos filtros.`
      : activeSpeciesInfo.slug === "exotico"
        ? "Aún no tenemos productos disponibles para especies exóticas en el catálogo."
        : `Aún no tenemos productos disponibles para ${activeSpeciesInfo.label.toLowerCase()} en el catálogo.`
    : trimmedSearchQuery
      ? `No encontramos productos para «${trimmedSearchQuery}»`
      : "No encontramos productos con estos filtros";

  return (
    <section className="products-catalog" id="catalogo" ref={panelRef}>
      <div className="catalog-mobile-toolbar">
        <button
          type="button"
          className="catalog-mobile-filter-toggle"
          aria-expanded={mobileFiltersOpen}
          aria-controls="catalog-filters-panel"
          onClick={() => setMobileFiltersOpen((open) => !open)}
        >
          <span>Filtros{hasActiveFilters ? ` (${activeFilterCount})` : ""}</span>
          <span aria-hidden="true">{mobileFiltersOpen ? "▲" : "▼"}</span>
        </button>
        {hasActiveFilters && (
          <button
            type="button"
            className="catalog-mobile-clear-btn"
            onClick={clearFilters}
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="catalog-layout">
        <Filters
          selectedFormats={selectedFormats}
          selectedLifeStages={selectedLifeStages}
          selectedNeeds={selectedNeeds}
          selectedBrands={selectedBrands}
          activeFilterCount={activeFilterCount}
          hasActiveFilters={hasActiveFilters}
          mobileOpen={mobileFiltersOpen}
          onToggleFormat={(format) => setSelectedFormats((prev) => toggleListValue(prev, format))}
          onToggleLifeStage={(stage) =>
            setSelectedLifeStages((prev) => toggleListValue(prev, stage))
          }
          onToggleNeed={(need) => setSelectedNeeds((prev) => toggleListValue(prev, need))}
          onToggleBrand={(brand) => setSelectedBrands((prev) => toggleListValue(prev, brand))}
          onClearFilters={clearFilters}
          onApplyFilters={() => setMobileFiltersOpen(false)}
        />
        <div className="catalog-main">
          {activeScopeItems.length > 0 && (
            <div className="catalog-active-cat-bar" role="status">
              <span className="catalog-active-scope-list">
                {activeScopeItems.map((item, idx) => (
                  <span key={item.label}>
                    {idx > 0 && " · "}
                    {item.label}: <strong>{item.value}</strong>
                  </span>
                ))}
              </span>
              <a
                href="/productos#catalogo"
                className="catalog-active-clear-link"
                onClick={resetCatalogScope}
              >
                Ver todos los productos
              </a>
            </div>
          )}
          <div className="catalog-heading">
            <h2 className="reveal-subtitle">
              <img src={`${A}/6e66c.svg`} alt="" />
              {headingTitle}
            </h2>
            <label>
              Ordenar por:{" "}
              <PillSelect
                ariaLabel="Ordenar productos"
                className="catalog-sort-select"
                value={sortBy}
                onChange={setSortBy}
                options={[
                  { value: "relevantes", label: "Más relevantes" },
                  { value: "menor-precio", label: "Menor precio" },
                  { value: "mayor-precio", label: "Mayor precio" },
                  { value: "mejor-valorados", label: "Mejor valorados" },
                ]}
              />
            </label>
          </div>
          {sortedProducts.length === 0 ? (
            <div className="catalog-empty" role="status">
              <p>{emptyMessage}</p>
              <div className="catalog-empty-actions">
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="catalog-empty-clear-btn"
                    onClick={clearFilters}
                  >
                    Limpiar filtros
                  </button>
                )}
                <a
                  href="/productos#catalogo"
                  className={
                    hasActiveFilters ? "catalog-empty-link-btn" : "catalog-empty-clear-btn"
                  }
                  onClick={resetCatalogScope}
                >
                  Ver todos los productos
                </a>
              </div>
            </div>
          ) : (
            <div className="catalog-rows">
              {rows.map((row, rowIndex) => (
                <div
                  className={`catalog-row puzzle-row${
                    activeCategorySlug ||
                    activeSpeciesSlug ||
                    activeBrandParam ||
                    hasActiveFilters ||
                    trimmedSearchQuery.length > 0 ||
                    sortBy !== "relevantes"
                      ? " is-assembled"
                      : ""
                  }`}
                  key={`${resultsSignature}-${rowIndex}`}
                >
                  {row.map((product, index) => (
                    <div
                      className="catalog-piece"
                      style={{ "--piece-delay": `${index * 30}ms` } as React.CSSProperties}
                      key={product.id}
                    >
                      <ProductCard
                        product={product}
                        className="catalog-card"
                        isFavorite={favoriteIds.includes(product.id)}
                        onAdd={onAddToCart}
                        onToggleFavorite={onToggleFavorite}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
          <div className="products-feature-grid">
            <FeatureCard
              className="feature-blue"
              lines={["Descubre su"]}
              highlightPrefix="etiqueta en"
              highlight="3D"
              href="/productos/ecaklin-limpieza/3d"
              imageSrc={`${A}/5cc0c.png`}
              imageAlt="Vista 3D interactiva de Ecaklin limpieza para perros"
            />
            <FeatureCard
              className="feature-pink"
              lines={["Aprende a", "cuidarlo con"]}
              highlightPrefix="nuestros"
              highlight="tutoriales"
              href={`/aprende/videotutoriales/${FEATURED_TUTORIAL_ID}`}
              imageSrc={featuredTutorialPoster}
              imageAlt="Portada del videotutorial de baño y cuidado para mascota"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

type Species = "Perro" | "Gato" | "Exótico";
type PetAge = "Cachorro" | "Adulto" | "Senior";
type PetNeed = "Higiene y baño" | "Pelaje y belleza" | "Salud y bienestar" | "Alimentación";

type SurveyChoice = {
  label: string;
  image: string;
  color: string;
  tint: string;
  icon?: string;
};

const speciesChoices: SurveyChoice[] = [
  {
    label: "Perro",
    image: "fff8d.png",
    icon: "1ffc6.svg",
    color: "#f0440d",
    tint: "#ffded3",
  },
  {
    label: "Gato",
    image: "76c0f.png",
    icon: "4c9e6.svg",
    color: "#2a92d1",
    tint: "#d6edff",
  },
  {
    label: "Exótico",
    image: "4a9b4.png",
    icon: "28df4.svg",
    color: "#0b5c44",
    tint: "#cfe3dc",
  },
];

const ageImages: Record<Species, string[]> = {
  Perro: ["fff8d.png", "427cf.png", "b25cc.png"],
  Gato: ["5e8a9.png", "76c0f.png", "a56fc.png"],
  Exótico: ["64eb9.png", "4a9b4.png", "e7285.png"],
};

const needChoices: SurveyChoice[] = [
  { label: "Higiene y baño", image: "50ba3.png", color: "#2a92d1", tint: "#d6edff" },
  { label: "Pelaje y belleza", image: "069e3.png", color: "#c87f00", tint: "#fdd8a8" },
  { label: "Salud y bienestar", image: "6c285.png", color: "#f0440d", tint: "#ffded3" },
  { label: "Alimentación", image: "b1e92.png", color: "#0b5c44", tint: "#cfe3dc" },
];

function SurveyOption({
  choice,
  selected,
  onSelect,
}: {
  choice: SurveyChoice;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      className={`survey-option${selected ? " is-selected" : ""}`}
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      style={
        {
          "--option-color": choice.color,
          "--option-tint": choice.tint,
        } as React.CSSProperties
      }
    >
      {selected && <img className="survey-selection-paw" src={`${A}/paw-cursor.png`} alt="" />}
      <span className="survey-option-art">
        <img src={`${A}/${choice.image}`} alt="" />
      </span>
      <span className="survey-option-label">
        {choice.icon && <img src={`${A}/${choice.icon}`} alt="" />}
        {choice.label}
      </span>
    </button>
  );
}

function recommendationsFor(species: Species, age: PetAge, need: PetNeed) {
  const byName = (...names: string[]) =>
    names
      .map((name) => products.find((product) => product.name === name))
      .filter(Boolean) as Product[];

  if (species === "Exótico") {
    return byName("Ecaótic solución auricular", "Nutri-Cal", "Salaris AD3E");
  }
  if (need === "Alimentación" && species === "Perro" && age === "Cachorro") {
    return byName("Ricocan cachorros", "De Patas cachorro de carne y cereal");
  }
  if (need === "Alimentación" && species === "Gato") {
    return byName("Applaws para gato", "Churu (4 tubos) Pollo", "Nutri-Cal");
  }
  if (need === "Alimentación") {
    return byName("Ricocan cachorros", "De Patas cachorro de carne y cereal", "Nutri-Cal");
  }
  if (need === "Pelaje y belleza") {
    return byName("Shampoo neutro", "Ecaklin Shampoo 2L", "Ecaklin limpieza Cats");
  }
  if (need === "Salud y bienestar") {
    return byName("Ecaderm crema regeneradora", "Ecaótic solución auricular", "Nutri-Cal");
  }
  return byName(
    "Ecaklin limpieza Cats",
    "Ecaklin cicatrizante",
    "Spray desodorizante",
    "Shampoo neutro",
  );
}

function IdealPage({
  cartCount,
  favoriteIds = [],
  onCartOpen,
  onAddToCart,
  onToggleFavorite,
}: {
  cartCount: number;
  favoriteIds?: string[];
  onCartOpen: () => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite?: (product: Product) => void;
}) {
  const stageRef = useRef<HTMLElement>(null);
  const quizPanelRef = useRef<HTMLElement>(null);
  const prevStepRef = useRef(1);
  const [step, setStep] = useState(1);
  const [species, setSpecies] = useState<Species | null>(null);
  const [age, setAge] = useState<PetAge | null>(null);
  const [need, setNeed] = useState<PetNeed | null>(null);
  const [quizAdded, setQuizAdded] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [finished, setFinished] = useState(false);
  const [horizontalProgress, setHorizontalProgress] = useState(0);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    const update = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const travel = Math.max(1, stage.offsetHeight - window.innerHeight);
      setHorizontalProgress(Math.max(0, Math.min(1, -stage.getBoundingClientRect().top / travel)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    document.addEventListener("scroll", update, { capture: true, passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", update);
      document.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const stepChanged = prevStepRef.current !== step;
    prevStepRef.current = step;
    if (!stepChanged && !finished) return;
    if (window.innerWidth > 700) {
      quizPanelRef.current?.scrollTo({ top: 0 });
      return;
    }
    const panel = quizPanelRef.current;
    if (!panel) return;
    const headerHeight = document.querySelector(".site-header")?.getBoundingClientRect().height ?? 98;
    const top = panel.getBoundingClientRect().top;
    if (top < headerHeight || top > window.innerHeight * 0.55) {
      window.scrollTo({
        top: Math.max(0, window.scrollY + top - headerHeight),
        behavior: "smooth",
      });
    }
  }, [step, finished]);

  const ages = (["Cachorro", "Adulto", "Senior"] as PetAge[]).map((label, index) => {
    const palette = speciesChoices.find((choice) => choice.label === species) ?? speciesChoices[0];
    return {
      label,
      image: ageImages[species ?? "Perro"][index],
      color: palette.color,
      tint: palette.tint,
      icon: palette.icon,
    };
  });
  const recommendations =
    species && age && need ? recommendationsFor(species, age, need) : ([] as Product[]);
  const selection = step === 1 ? species : step === 2 ? age : step === 3 ? need : null;
  const canContinue = step === 4 ? quizAdded : Boolean(selection);

  const closeToHero = () => {
    setStep(1);
    setFinished(false);
    window.scrollTo({ top: stageRef.current?.offsetTop ?? 0, behavior: "smooth" });
  };
  const prev = () => {
    if (step > 1) {
      setStep((value) => value - 1);
    }
  };
  const next = () => {
    if (!canContinue) return;
    if (step < 4) {
      setStep((value) => value + 1);
      return;
    }
    setFinished(true);
  };
  const addRecommended = (product: Product) => {
    onAddToCart(product);
    setQuizAdded(true);
  };

  return (
    <div className="page ideal-page">
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />
      <section className="ideal-scroll-stage" ref={stageRef}>
        <div className="ideal-sticky-viewport">
          <div
            className="ideal-horizontal-track"
            style={{ transform: `translate3d(${-horizontalProgress * 50}%, 0, 0)` }}
          >
            <section className="ideal-hero-panel" aria-label="Encuentra el cuidado ideal">
              <img src={`${A}/4f327.png`} alt="" />
              <h1>
                Hagamos una <mark>breve encuesta</mark> para conocer a tu engreído
              </h1>
              <p>Desliza hacia abajo para comenzar</p>
            </section>
            <section
              ref={quizPanelRef}
              className={`ideal-quiz-panel${horizontalProgress < 0.98 ? " is-entering" : ""}`}
              aria-live="polite"
            >
              <button
                className="ideal-close"
                type="button"
                onClick={closeToHero}
                aria-label="Cerrar"
              >
                <img src={`${A}/41b61.svg`} alt="" />
              </button>
              {finished ? (
                <div className="survey-finished">
                  <img src={`${A}/survey-finished-paw.svg`} alt="" />
                  <h2>¡Encuesta completada!</h2>
                  <p>Guardamos tu selección y los productos elegidos en el carrito.</p>
                  <button className="survey-next" type="button" onClick={onCartOpen}>
                    Ver carrito
                  </button>
                </div>
              ) : (
                <div className={`survey-content survey-step-${step}`}>
                  <span className="survey-step-count">Paso {step} de 4</span>
                  <h2>
                    {step === 1 && "¿Quién es tu compañero?"}
                    {step === 2 && "¿Qué edad tiene?"}
                    {step === 3 && "¿Qué necesita ahora?"}
                    {step === 4 && "¡Encontramos su cuidado ideal!"}
                  </h2>
                  <p className="survey-description">
                    {step === 1 && "Cuéntanos qué tipo de mascota tienes para aconsejarte mejor"}
                    {step === 2 && "Así encontramos productos adecuados para su etapa de vida"}
                    {step === 3 && "Elige su principal necesidad"}
                    {step === 4 &&
                      "Según las respuestas, estos productos son perfectos para tu compañero"}
                  </p>

                  {step === 1 && (
                    <div className="survey-options">
                      {speciesChoices.map((choice) => (
                        <SurveyOption
                          choice={choice}
                          selected={species === choice.label}
                          onSelect={() => {
                            if (species !== choice.label) {
                              setSpecies(choice.label as Species);
                              setAge(null);
                            }
                          }}
                          key={choice.label}
                        />
                      ))}
                    </div>
                  )}
                  {step === 2 && (
                    <div className="survey-options">
                      {ages.map((choice) => (
                        <SurveyOption
                          choice={choice}
                          selected={age === choice.label}
                          onSelect={() => setAge(choice.label as PetAge)}
                          key={choice.label}
                        />
                      ))}
                    </div>
                  )}
                  {step === 3 && (
                    <div className="survey-options survey-options-four">
                      {needChoices.map((choice) => (
                        <SurveyOption
                          choice={choice}
                          selected={need === choice.label}
                          onSelect={() => setNeed(choice.label as PetNeed)}
                          key={choice.label}
                        />
                      ))}
                    </div>
                  )}
                  {step === 4 && (
                    <div className="survey-results">
                      {recommendations.map((product) => (
                        <ProductCard
                          product={product}
                          className="survey-product-card"
                          isFavorite={favoriteIds.includes(product.id)}
                          onAdd={addRecommended}
                          onToggleFavorite={onToggleFavorite}
                          onDetails={setDetailProduct}
                          key={product.id}
                        />
                      ))}
                    </div>
                  )}
                  <div className="survey-controls">
                    <img
                      className="survey-progress"
                      src={`${A}/${["4dab7.svg", "9b510.svg", "ada7f.svg", "aa458.svg"][step - 1]}`}
                      alt=""
                    />
                    <div className="survey-controls-buttons">
                      {step > 1 && (
                        <button className="survey-back" type="button" onClick={prev}>
                          <span aria-hidden="true">←</span>
                          <span>Atrás</span>
                        </button>
                      )}
                      <button
                        className="survey-next"
                        type="button"
                        onClick={next}
                        disabled={!canContinue}
                      >
                        <span>Siguiente</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </section>
      {detailProduct && (
        <div className="product-detail-backdrop" role="presentation">
          <section className="product-detail-modal" role="dialog" aria-modal="true">
            <button
              className="detail-close"
              type="button"
              aria-label="Cerrar detalle"
              onClick={() => setDetailProduct(null)}
            >
              ×
            </button>
            <img src={`${A}/${detailProduct.image}`} alt={detailProduct.name} />
            <div>
              <span>{detailProduct.tags.join(" · ")}</span>
              <h2>{detailProduct.name}</h2>
              <p>{detailProduct.description}</p>
              <strong>{detailProduct.price}</strong>
              <button
                className="survey-next"
                type="button"
                onClick={() => {
                  addRecommended(detailProduct);
                  setDetailProduct(null);
                }}
              >
                Agregar al carrito
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function FavoritesDrawer({
  favorites,
  open,
  onClose,
  onAddToCart,
  onRemoveFavorite,
  onOpenProduct,
}: {
  favorites: Product[];
  open: boolean;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onRemoveFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}) {
  return (
    <aside className={`cart-drawer${open ? " is-open" : ""}`} aria-hidden={!open}>
      <div>
        <h2>Favoritos</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar favoritos">
          ×
        </button>
      </div>
      {favorites.length === 0 ? (
        <p>Aún no guardaste productos en favoritos.</p>
      ) : (
        favorites.map((product) => (
          <article key={product.id}>
            <img src={`${A}/${product.image}`} alt="" />
            <div className="cart-item-body">
              {product.hasDetailSheet ? (
                <button
                  type="button"
                  className="cart-item-title-btn"
                  onClick={() => {
                    onClose();
                    onOpenProduct(product);
                  }}
                >
                  {product.name}
                </button>
              ) : (
                <strong>{product.name}</strong>
              )}
              <span className="cart-item-price">{product.price}</span>
              <div className="fav-item-actions">
                <button type="button" onClick={() => onAddToCart(product)}>
                  Agregar al carrito
                </button>
                <button
                  type="button"
                  className="is-remove"
                  aria-label={`Quitar ${product.name} de favoritos`}
                  onClick={() => onRemoveFavorite(product)}
                >
                  Quitar
                </button>
              </div>
            </div>
          </article>
        ))
      )}
    </aside>
  );
}

function ProductsPage({
  activeCategorySlug = null,
  activeSpeciesSlug = null,
  activeSearchQuery = "",
  activeBrandParam = "",
  onClearAll,
  cartCount,
  favoriteIds,
  onCartOpen,
  onAddToCart,
  onToggleFavorite,
}: {
  activeCategorySlug?: CatalogCategorySlug | null;
  activeSpeciesSlug?: CatalogSpeciesSlug | null;
  activeSearchQuery?: string;
  activeBrandParam?: string;
  onClearAll?: () => void;
  cartCount: number;
  favoriteIds: string[];
  onCartOpen: () => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const pickerRef = useRef<HTMLElement>(null);
  const categoriesRef = useRef<HTMLElement>(null);
  const catalogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    const hashId = window.location.hash.replace(/^#/, "");
    if (hashId) {
      const timer = window.setTimeout(() => {
        document.getElementById(hashId)?.scrollIntoView({ behavior: "auto" });
      }, 0);
      return () => window.clearTimeout(timer);
    }
    if (activeCategorySlug || activeSpeciesSlug || activeSearchQuery || activeBrandParam) {
      const timer = window.setTimeout(() => {
        document.getElementById("catalogo")?.scrollIntoView({ behavior: "auto" });
      }, 0);
      return () => window.clearTimeout(timer);
    }
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    return () => window.clearTimeout(timer);
  }, [activeCategorySlug, activeSpeciesSlug, activeSearchQuery, activeBrandParam]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight || 1;
      const pairs = [
        [heroRef.current, pickerRef.current],
        [pickerRef.current, categoriesRef.current],
        [categoriesRef.current, catalogRef.current],
      ] as const;
      pairs.forEach(([source, incoming]) => {
        if (!source || !incoming) return;
        const progress = Math.max(
          0,
          Math.min(1, 1 - incoming.getBoundingClientRect().top / height),
        );
        source.style.setProperty("--stack-progress", String(progress));
      });
    };
    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    return () => {
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const handleSelectPet = (slug: CatalogSpeciesSlug) => {
    navigateToPath(`/productos?mascota=${slug}#catalogo`);
  };

  const handleSelectCategory = (slug: CatalogCategorySlug | null) => {
    const targetPath = slug ? `/productos/categoria/${slug}#catalogo` : "/productos#catalogo";
    navigateToPath(targetPath);
  };

  return (
    <div className="page products-page">
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />
      <div className="products-hero-stage">
        <ProductsHero panelRef={heroRef} />
      </div>
      <main className="products-stack">
        <PetPicker
          panelRef={pickerRef}
          activeSpeciesSlug={activeSpeciesSlug}
          onSelectPet={handleSelectPet}
        />
        <ProductsCategories panelRef={categoriesRef} onSelectCategory={handleSelectCategory} />
        <ProductsCatalog
          key={`${activeCategorySlug ?? "general"}|${activeSpeciesSlug ?? "all"}|${activeSearchQuery}|${activeBrandParam}`}
          panelRef={catalogRef}
          activeCategorySlug={activeCategorySlug}
          activeSpeciesSlug={activeSpeciesSlug}
          activeSearchQuery={activeSearchQuery}
          activeBrandParam={activeBrandParam}
          onClearAll={onClearAll ?? (() => handleSelectCategory(null))}
          favoriteIds={favoriteIds}
          onAddToCart={onAddToCart}
          onToggleFavorite={onToggleFavorite}
        />
      </main>
      <Footer showNewsletter={false} />
    </div>
  );
}

function HomePage({
  cartCount,
  favoriteIds,
  onCartOpen,
  onAddToCart,
  onToggleFavorite,
}: {
  cartCount: number;
  favoriteIds: string[];
  onCartOpen: () => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const discoveryRef = useRef<HTMLElement>(null);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight || 1;
      const pairs = [
        [heroRef.current, discoveryRef.current],
        [discoveryRef.current, document.querySelector<HTMLElement>(".showcase")],
      ] as const;
      pairs.forEach(([source, incoming]) => {
        if (!source || !incoming) return;
        const progress = Math.max(
          0,
          Math.min(1, 1 - incoming.getBoundingClientRect().top / height),
        );
        source.style.setProperty("--stack-progress", String(progress));
      });
    };
    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    return () => {
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="page">
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />
      <div className="hero-stage">
        <Hero panelRef={heroRef} />
      </div>
      <main className="content-stack">
        <Discovery panelRef={discoveryRef} />
        <Showcase
          favoriteIds={favoriteIds}
          onAddToCart={onAddToCart}
          onToggleFavorite={onToggleFavorite}
        />
      </main>
      <Footer />
    </div>
  );
}

function usePageReveals(route: string) {
  useEffect(() => {
    let frame = 0;
    const revealVisible = () => {
      frame = 0;
      const triggerLine = window.innerHeight * 0.88;
      document
        .querySelectorAll<HTMLElement>(".reveal-subtitle:not(.is-revealed)")
        .forEach((node) => {
          const rect = node.getBoundingClientRect();
          if (rect.top < triggerLine && rect.bottom > 0) node.classList.add("is-revealed");
        });
      document.querySelectorAll<HTMLElement>(".puzzle-row:not(.is-assembled)").forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.top < triggerLine && rect.bottom > 0) node.classList.add("is-assembled");
      });
      document.querySelectorAll<HTMLElement>(".care-title:not(.is-bouncing)").forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.top < triggerLine && rect.bottom > 0) node.classList.add("is-bouncing");
      });
    };
    const requestReveal = () => {
      if (!frame) frame = window.requestAnimationFrame(revealVisible);
    };
    const initialFrame = window.requestAnimationFrame(revealVisible);
    window.addEventListener("scroll", requestReveal, { passive: true });
    window.addEventListener("resize", requestReveal);
    return () => {
      window.cancelAnimationFrame(initialFrame);
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestReveal);
      window.removeEventListener("resize", requestReveal);
    };
  }, [route]);
}

type BlogArticle = {
  id: string;
  image: string;
  title: string;
  question: string;
  summary: string;
  tips: string[];
};

const blogArticles: BlogArticle[] = [
  {
    id: "desparasitacion",
    image: "blog-1.png",
    title: "Desparasitación interna y externa",
    question:
      "¿Cada cuánto tiempo debo darle pastillas para los parásitos intestinales y aplicar pipetas o collares antipulgas?",
    summary:
      "Mantener al día la desparasitación protege la salud digestiva de tu mascota y evita contagios en casa.",
    tips: [
      "Desparasitación interna: generalmente cada 3 meses en adultos, y con mayor frecuencia en cachorros según peso y criterio veterinario.",
      "Antipulgas y garrapatas: las pipetas o comprimidos mensuales suelen cubrir 30 a 90 días según la fórmula elegida.",
      "Complementa revisando su pelaje después de paseos en parques o zonas con vegetación alta.",
    ],
  },
  {
    id: "vacunacion",
    image: "blog-2.png",
    title: "Calendario de vacunación",
    question:
      "¿Qué vacunas necesita mi mascota según su edad y con qué frecuencia se aplican los refuerzos?",
    summary:
      "Las vacunas fortalecen el sistema inmune desde las primeras semanas de vida y requieren refuerzos anuales.",
    tips: [
      "En cachorros y gatitos, el esquema inicial suele comenzar entre las 6 y 8 semanas con refuerzos cada 3 a 4 semanas.",
      "En etapa adulta, se recomienda una revacunación anual evaluada junto a su médico veterinario.",
      "Guarda siempre su cartilla o carnet de vacunación actualizado para viajes, guarderías o controles.",
    ],
  },
  {
    id: "esterilizacion",
    image: "blog-3.png",
    title: "Esterilización o castración",
    question:
      "¿Cuál es la edad ideal para operar a mi mascota y qué cuidados postoperatorios requiere?",
    summary:
      "Es una intervención segura que previene enfermedades reproductivas y mejora el bienestar a largo plazo.",
    tips: [
      "La edad recomendada varía entre los 5 y 12 meses según especie, raza y tamaño; consúltalo en su chequeo previo.",
      "Tras la cirugía, usa collar isabelino o faja quirúrgica para evitar que lama la herida.",
      "Mantén reposo relativo durante los primeros 7 a 10 días y revisa diariamente que la incisión esté limpia y seca.",
    ],
  },
  {
    id: "chequeos-generales",
    image: "blog-4.png",
    title: "Chequeos generales",
    question:
      "¿Con qué frecuencia debo llevar a mi mascota sana a una revisión veterinaria de rutina?",
    summary:
      "La medicina preventiva permite detectar a tiempo cambios silenciosos antes de que aparezcan síntomas graves.",
    tips: [
      "Mascotas jóvenes y adultas sanas: al menos 1 consulta preventiva completa al año.",
      "Mascotas senior (desde los 7 años aprox.): controles cada 6 meses con análisis básicos de sangre u orina.",
      "Aprovecha la visita para controlar peso, estado dental, oídos, piel y calendario sanitario.",
    ],
  },
  {
    id: "apetito-o-sed",
    image: "blog-5.png",
    title: "Cambios en el apetito o sed",
    question:
      "¿Por qué mi mascota dejó de comer o está tomando mucha más agua de lo normal?",
    summary:
      "Alteraciones repentinas en el consumo de alimento o agua son señales tempranas que conviene observar con atención.",
    tips: [
      "El calor, el ejercicio intenso o un cambio de dieta pueden explicar variaciones leves, pero si duran más de 24-48 horas consulta al veterinario.",
      "El aumento marcado de sed acompañado de orina frecuente puede asociarse a desequilibrios renales, hormonales o metabólicos.",
      "En gatos, pasar más de 24 horas sin comer requiere atención veterinaria rápida.",
    ],
  },
  {
    id: "problemas-digestivos",
    image: "blog-6.png",
    title: "Problemas digestivos",
    question:
      "¿Cuándo es preocupante un episodio de vómito, diarrea o estreñimiento?",
    summary:
      "Saber distinguir un malestar pasajero de una urgencia ayuda a actuar rápido y evitar deshidratación.",
    tips: [
      "Acude de inmediato si notas sangre en el vómito o heces, decaimiento extremo, fiebre o abdomen inflamado.",
      "Evita automedicar con fármacos de uso humano y ofrece agua fresca en pequeñas cantidades.",
      "Un episodio aislado sin otros síntomas debe vigilarse de cerca durante las siguientes 12 a 24 horas.",
    ],
  },
  {
    id: "frecuencia-de-bano",
    image: "blog-7.png",
    title: "Frecuencia de baño",
    question:
      "¿Cada cuánto tiempo puedo bañar a mi perro o gato sin dañar su piel y qué tipo de champú debo usar?",
    summary:
      "Usar productos formulados para el pH de su piel mantiene la barrera cutánea saludable y el pelaje suave.",
    tips: [
      "En perros, la frecuencia habitual oscila entre cada 3 y 6 semanas según tipo de pelaje y actividad.",
      "Los gatos suelen acicalarse solos y solo necesitan baño puntual si se ensucian o por indicación veterinaria.",
      "Utiliza siempre champú específico para mascotas y seca muy bien sus pliegues y orejas al terminar.",
    ],
  },
  {
    id: "salud-dental",
    image: "blog-8.png",
    title: "Salud dental",
    question:
      "¿Cómo debo cepillarle los dientes, qué productos son seguros y cómo prevenir el sarro y el mal aliento?",
    summary:
      "El cuidado bucal regular previene enfermedad periodontal, dolor al masticar y problemas en órganos internos.",
    tips: [
      "Cepilla sus dientes 2 a 3 veces por semana usando pasta enzimática veterinaria (nunca pasta humana con flúor o xilitol).",
      "Introduce el cepillo poco a poco con premios y sesiones cortas para que lo asocie como algo positivo.",
      "Complementa con snacks dentales adecuados a su tamaño y revisiones de encías en consulta.",
    ],
  },
  {
    id: "limpieza-oidos-ojos",
    image: "blog-9.png",
    title: "Limpieza de oídos y ojos",
    question:
      "¿Cómo limpiar sus orejas para evitar infecciones (otitis) y cómo retirar las legañas de forma segura?",
    summary:
      "Una higiene suave y con soluciones específicas evita irritaciones e infecciones frecuentes.",
    tips: [
      "Para los oídos, aplica solución auricular veterinaria y retira el exceso suavemente con una gasa sin introducir hisopos en el canal auditivo.",
      "Para los ojos, usa una gasa distinta por cada ojo humedecida en solución fisiológica desde el lagrimal hacia afuera.",
      "Si detectas mal olor, enrojecimiento, rascado constante o secreción espesa, agenda revisión veterinaria.",
    ],
  },
];

function BlogsPage({ cartCount, onCartOpen }: { cartCount: number; onCartOpen: () => void }) {
  const [selectedArticle, setSelectedArticle] = useState<BlogArticle | null>(null);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!selectedArticle) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedArticle(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedArticle]);

  const scrollToArticles = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    document.getElementById("articulos")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="page blogs-page">
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />

      <div className="blogs-breadcrumb-bar">
        <nav className="blogs-breadcrumb" aria-label="Ruta de navegación">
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
          <span className="blogs-breadcrumb-parent">Aprende</span>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="blogs-breadcrumb-current" aria-current="page">
            Blogs
          </span>
        </nav>
      </div>

      <section className="blogs-hero" aria-label="Aprende a cuidarlo paso a paso">
        <div className="blogs-hero-inner">
          <div className="blogs-hero-copy">
            <h1>
              <svg
                className="blogs-hero-rays"
                viewBox="0 0 48 48"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="22"
                  y="3"
                  width="6"
                  height="16"
                  rx="3"
                  transform="rotate(-14 22 3)"
                  fill="#FEAC1D"
                  stroke="#FFF7DB"
                  strokeWidth="1.5"
                />
                <rect
                  x="9"
                  y="11"
                  width="6"
                  height="16"
                  rx="3"
                  transform="rotate(-44 9 11)"
                  fill="#FEAC1D"
                  stroke="#FFF7DB"
                  strokeWidth="1.5"
                />
                <rect
                  x="2"
                  y="25"
                  width="6"
                  height="15"
                  rx="3"
                  transform="rotate(-74 2 25)"
                  fill="#FEAC1D"
                  stroke="#FFF7DB"
                  strokeWidth="1.5"
                />
              </svg>
              <span className="blogs-hero-line1">Aprende a cuidarlo</span>
              <mark>paso a paso</mark>
            </h1>
            <p>Encuentra el artículo ideal para tu situación.</p>
            <a className="blogs-hero-cta" href="#articulos" onClick={scrollToArticles}>
              Explorar artículos <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
        <div className="blogs-hero-art">
          <img
            src={`${A}/blog-hero-pets.png`}
            alt="Un perro y un gato con las patas sobre la onda crema y un foco amarillo sobre sus cabezas"
          />
        </div>
        <svg
          className="blogs-hero-wave"
          viewBox="0 0 3840 1216"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,1048 C340,1022 680,1034 1020,1054 C1360,1072 1680,1012 1920,1034 L3840,1034 L3840,1216 L0,1216 Z"
            fill="#FCF9F5"
          />
        </svg>
      </section>

      <main className="blogs-main" id="articulos">
        <section className="blogs-grid" aria-label="Artículos de cuidado">
          {blogArticles.map((article) => {
            const detailPath =
              article.id === "vacunacion"
                ? "/aprende/blogs/calendario-de-vacunacion"
                : article.id === "desparasitacion"
                  ? "/aprende/blogs/desparasitacion-interna-y-externa"
                  : article.id === "esterilizacion"
                    ? "/aprende/blogs/esterilizacion-o-castracion"
                    : article.id === "chequeos-generales"
                      ? "/aprende/blogs/chequeos-generales"
                      : article.id === "apetito-o-sed"
                        ? "/aprende/blogs/cambios-en-el-apetito-o-sed"
                        : article.id === "problemas-digestivos"
                          ? "/aprende/blogs/problemas-digestivos"
                          : article.id === "frecuencia-de-bano"
                            ? "/aprende/blogs/frecuencia-de-bano"
                            : article.id === "salud-dental"
                              ? "/aprende/blogs/salud-dental"
                              : article.id === "limpieza-oidos-ojos"
                                ? "/aprende/blogs/limpieza-de-oidos-y-ojos"
                                : null;
            return (
              <article className="blog-card" key={article.id}>
                {detailPath ? (
                  <a
                    className="blog-card-media"
                    href={detailPath}
                    onClick={(event) => navigateTo(event, detailPath)}
                  >
                    <img src={`${A}/${article.image}`} alt={article.title} />
                  </a>
                ) : (
                  <div className="blog-card-media">
                    <img src={`${A}/${article.image}`} alt={article.title} />
                  </div>
                )}
                <div className="blog-card-body">
                  <h2>
                    {detailPath ? (
                      <a href={detailPath} onClick={(event) => navigateTo(event, detailPath)}>
                        {article.title}
                      </a>
                    ) : (
                      article.title
                    )}
                  </h2>
                  <p>{article.question}</p>
                  {detailPath ? (
                    <a
                      className="blog-card-cta"
                      href={detailPath}
                      onClick={(event) => navigateTo(event, detailPath)}
                    >
                      Lee todo sobre ello aquí
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="blog-card-cta"
                      onClick={() => setSelectedArticle(article)}
                    >
                      Lee todo sobre ello aquí
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </main>

      <div className="blogs-footer-wave" aria-hidden="true">
        <svg viewBox="0 0 1920 110" preserveAspectRatio="none">
          <path
            d="M0,44 C310,-6 690,82 1080,36 C1420,-4 1710,36 1920,58 L1920,110 L0,110 Z"
            fill="#E4592C"
          />
          <path
            d="M0,56 C330,10 700,88 1090,46 C1430,8 1720,44 1920,66 L1920,110 L0,110 Z"
            fill="#FEAC1D"
          />
          <path
            d="M0,68 C350,24 720,92 1100,56 C1440,22 1730,52 1920,76 L1920,110 L0,110 Z"
            fill="#0B5C44"
          />
        </svg>
      </div>

      <Footer showNewsletter={false} />

      {selectedArticle && (
        <div
          className="product-detail-backdrop"
          role="presentation"
          onClick={() => setSelectedArticle(null)}
        >
          <section
            className="product-detail-modal blog-reader-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="blog-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="detail-close"
              type="button"
              aria-label="Cerrar artículo"
              onClick={() => setSelectedArticle(null)}
            >
              ×
            </button>
            <img src={`${A}/${selectedArticle.image}`} alt={selectedArticle.title} />
            <div>
              <span>ApuraPet · Guía veterinaria</span>
              <h2 id="blog-modal-title">{selectedArticle.title}</h2>
              <p className="blog-modal-question">{selectedArticle.question}</p>
              <p>{selectedArticle.summary}</p>
              <ul className="blog-modal-tips">
                {selectedArticle.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

const vacDogSchedule = [
  { age: "6-8 semanas", vaccines: "Parvovirus, moquillo, hepatitis y parainfluenza." },
  { age: "10-12 semanas", vaccines: "Refuerzo de la vacuna cuádruple." },
  { age: "14-16 semanas", vaccines: "Quíntuple o séxtuple (+ leptospirosis, según riesgo)." },
  { age: "A partir de 1 año", vaccines: "Refuerzo anual de las vacunas principales y antirrábica." },
];

const vacCatSchedule = [
  { age: "6-8 semanas", vaccines: "Triple felina (panleucopenia, rinotraqueítis y calicivirus)." },
  { age: "10-12 semanas", vaccines: "Refuerzo de la triple felina." },
  { age: "14-16 semanas", vaccines: "Antirrábica (según normativa de tu zona)." },
  { age: "A partir de 1 año", vaccines: "Refuerzo anual de la triple felina y antirrábica." },
];

const vacRelatedArticles = [
  {
    image: "blog-1.png",
    title: "Desparasitación interna y externa",
    subtitle: "Cada cuánto y qué producto usar.",
    href: "/aprende/blogs",
  },
  {
    image: "blog-4.png",
    title: "Chequeos generales",
    subtitle: "Con qué frecuencia llevarlo al veterinario.",
    href: "/aprende/blogs",
  },
  {
    image: "blog-3.png",
    title: "Esterilización o castración",
    subtitle: "Edad ideal y cuidados postoperatorios.",
    href: "/aprende/blogs",
  },
];

function VacunacionBlogPage({
  cartCount,
  onCartOpen,
}: {
  cartCount: number;
  onCartOpen: () => void;
}) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [consultOpen, setConsultOpen] = useState(false);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    const prevTitle = document.title;
    document.title = "Calendario de vacunación para tu mascota | ApuraPet";
    return () => {
      window.clearTimeout(timer);
      document.title = prevTitle;
    };
  }, []);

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

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );

    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="page vac-page" ref={pageRef}>
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />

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
          <span className="blogs-breadcrumb-parent">Aprende</span>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <a href="/aprende/blogs" onClick={(event) => navigateTo(event, "/aprende/blogs")}>
            Blogs
          </a>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="blogs-breadcrumb-current" aria-current="page">
            Calendario de vacunación
          </span>
        </nav>
      </div>

      <section className="vac-hero" aria-label="Introducción al artículo">
        <div className="vac-hero-copy">
          <span className="vac-pill">Salud y prevención</span>
          <h1 className="vac-title-enter">Calendario de vacunación para tu mascota</h1>
          <p>
            Conoce qué vacunas necesita tu perro o gato, cuándo aplicarlas y cada cuánto reforzarlas
            para mantenerlo sano y protegido.
          </p>
          <div className="vac-meta">
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <path
                  d="M9.5 14.5L11.2 16.2L14.8 12.6"
                  stroke="#024E33"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              6 min de lectura
            </span>
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <circle cx="12" cy="14.5" r="2.2" fill="#024E33" />
              </svg>
              Actualizado: 25 nov. 2026
            </span>
          </div>
        </div>
        <div className="vac-hero-media">
          <img
            src={`${A}/blog-vacunacion-hero.png`}
            alt="Veterinaria vacunando a un perro golden retriever feliz"
          />
        </div>
      </section>

      <main className="vac-layout">
        <article className="vac-article-col">
          <section className="vac-why-row vac-reveal">
            <div className="vac-why-copy">
              <h2>¿Por qué es importante vacunar a mi mascota?</h2>
              <p>
                Las vacunas fortalecen el sistema inmunológico de tu perro o gato previniendo
                enfermedades graves, contagiosas e incluso mortales. Además protegen la salud de
                otras mascotas y de tu familia.
              </p>
            </div>
            <aside className="vac-benefit-box" aria-label="Beneficio principal">
              <svg width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
                <path
                  d="M21 3L5 9.6V22.4C5 32.8 11.8 41.3 21 44C30.2 41.3 37 32.8 37 22.4V9.6L21 3Z"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.5 23.2L19 27.7L28 18.7"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p>
                Una mascota vacunada vive más, con mejor calidad de vida y menos riesgos de
                enfermedades.
              </p>
            </aside>
          </section>

          <section className="vac-schedule-section">
            <div className="vac-reveal">
              <h2>Calendario de vacunación recomendado</h2>
              <p>
                El esquema puede variar según la edad, el estilo de vida y la recomendación de tu
                veterinario. Este es un calendario general:
              </p>
            </div>
            <div className="vac-tables-grid">
              <section
                className="vac-species-card vac-dogs vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
                aria-label="Calendario de vacunación para perros"
              >
                <h3>
                  <svg width="34" height="30" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#E4592C" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#E4592C" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#E4592C" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#E4592C" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#E4592C"
                    />
                  </svg>
                  Perros
                </h3>
                <div className="vac-table-box">
                  <div className="vac-table-head">
                    <span>Edad</span>
                    <span>Vacunas</span>
                  </div>
                  <div className="vac-table-rows">
                    {vacDogSchedule.map((row) => (
                      <div className="vac-table-row" key={row.age}>
                        <strong>{row.age}</strong>
                        <span>{row.vaccines}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section
                className="vac-species-card vac-cats vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
                aria-label="Calendario de vacunación para gatos"
              >
                <h3>
                  <svg width="34" height="30" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#2E87C8" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#2E87C8" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#2E87C8" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#2E87C8" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#2E87C8"
                    />
                  </svg>
                  Gatos
                </h3>
                <div className="vac-table-box">
                  <div className="vac-table-head">
                    <span>Edad</span>
                    <span>Vacunas</span>
                  </div>
                  <div className="vac-table-rows">
                    {vacCatSchedule.map((row) => (
                      <div className="vac-table-row" key={row.age}>
                        <strong>{row.age}</strong>
                        <span>{row.vaccines}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </section>

          <section className="vac-boosters-section">
            <div className="vac-reveal">
              <h2>¿Cada cuánto se aplican los refuerzos?</h2>
              <p>
                En la mayoría de casos, los refuerzos se aplican una vez al año. Sin embargo, tu
                veterinario puede ajustar la frecuencia según:
              </p>
            </div>
            <div className="vac-boosters-grid">
              <div
                className="vac-booster-item vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
              >
                <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                  <ellipse cx="7.5" cy="13" rx="2.5" ry="3.5" transform="rotate(-16 7.5 13)" stroke="#E4592C" strokeWidth="2" />
                  <ellipse cx="14.5" cy="8.5" rx="2.5" ry="3.6" transform="rotate(-5 14.5 8.5)" stroke="#E4592C" strokeWidth="2" />
                  <ellipse cx="22.5" cy="8.7" rx="2.5" ry="3.6" transform="rotate(8 22.5 8.7)" stroke="#E4592C" strokeWidth="2" />
                  <ellipse cx="29" cy="13.5" rx="2.5" ry="3.4" transform="rotate(20 29 13.5)" stroke="#E4592C" strokeWidth="2" />
                  <path
                    d="M18.3 16.5C13.6 16.5 9.8 20.6 9.8 24.8C9.8 28 12.6 29.8 18.3 29.8C24 29.8 26.8 28 26.8 24.8C26.8 20.6 23 16.5 18.3 16.5Z"
                    stroke="#E4592C"
                    strokeWidth="2"
                  />
                </svg>
                <span>La edad y condición de tu mascota</span>
              </div>
              <div
                className="vac-booster-item vac-reveal"
                style={{ "--reveal-delay": "95ms" } as React.CSSProperties}
              >
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
                  <path
                    d="M5 15.2L17 5.5L29 15.2V28C29 28.8 28.3 29.5 27.5 29.5H6.5C5.7 29.5 5 28.8 5 28V15.2Z"
                    stroke="#E4592C"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M13 29.5V20H21V29.5"
                    stroke="#E4592C"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Su entorno y nivel de exposición.</span>
              </div>
              <div
                className="vac-booster-item vac-reveal"
                style={{ "--reveal-delay": "190ms" } as React.CSSProperties}
              >
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
                  <path
                    d="M17 29.5C17 29.5 5.5 22.3 5.5 13.8C5.5 9.8 8.6 6.8 12.4 6.8C14.7 6.8 16.6 8 17 9.6C17.4 8 19.3 6.8 21.6 6.8C25.4 6.8 28.5 9.8 28.5 13.8C28.5 22.3 17 29.5 17 29.5Z"
                    stroke="#E4592C"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Las enfermedades más comunes en tu zona.</span>
              </div>
            </div>
          </section>

          <section className="vac-tip-card vac-reveal" aria-label="Tip ApuraPet">
            <img src={`${A}/e8c7c.png`} alt="" />
            <strong>Tip ApuraPet</strong>
            <p>
              Lleva un control de las vacunas de tu mascota y mantén su carné de vacunación siempre
              actualizado. Así podrás recordar fácilmente sus próximos refuerzos.
            </p>
          </section>
        </article>

        <aside className="vac-sidebar" aria-label="Artículos relacionados y orientación">
          <div className="vac-related-block">
            <h2 className="vac-reveal">Artículos relacionados</h2>
            <div className="vac-related-list">
              {vacRelatedArticles.map((item, index) => (
                <a
                  className="vac-related-card vac-reveal"
                  style={{ "--reveal-delay": `${index * 95}ms` } as React.CSSProperties}
                  href={item.href}
                  onClick={(event) => navigateTo(event, item.href)}
                  key={item.title}
                >
                  <img src={`${A}/${item.image}`} alt={item.title} />
                  <div className="vac-related-copy">
                    <h3>{item.title}</h3>
                    <p>{item.subtitle}</p>
                  </div>
                  <span className="vac-related-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div
            className="vac-consult-card vac-reveal"
            style={{ "--reveal-delay": "140ms" } as React.CSSProperties}
          >
            <svg width="46" height="40" viewBox="0 0 46 40" fill="none" aria-hidden="true">
              <path
                d="M23 30C23 30 23 14 23 7C27.5 11.5 28.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C23 30 18.5 21 23 7C18.5 11.5 17.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C15 27.5 10.5 21 11 12.5C17 14 21.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C31 27.5 35.5 21 35 12.5C29 14 24.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C14 31 8 27 6 20.5C12.5 20.5 18 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C32 31 38 27 40 20.5C33.5 20.5 28 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            </svg>
            <h3>¿Tienes dudas sobre las vacunas de tu mascota?</h3>
            <p>Nuestros veterinarios pueden orientarte.</p>
            <button
              type="button"
              className="vac-consult-btn"
              onClick={() => {
                setConsultOpen(true);
              }}
            >
              Consultar ahora <span aria-hidden="true">→</span>
            </button>
          </div>
        </aside>
      </main>

      <div className="blogs-footer-wave" aria-hidden="true">
        <svg viewBox="0 0 1920 110" preserveAspectRatio="none">
          <path
            d="M0,44 C310,-6 690,82 1080,36 C1420,-4 1710,36 1920,58 L1920,110 L0,110 Z"
            fill="#E4592C"
          />
          <path
            d="M0,56 C330,10 700,88 1090,46 C1430,8 1720,44 1920,66 L1920,110 L0,110 Z"
            fill="#FEAC1D"
          />
          <path
            d="M0,68 C350,24 720,92 1100,56 C1440,22 1730,52 1920,76 L1920,110 L0,110 Z"
            fill="#0B5C44"
          />
        </svg>
      </div>

      <Footer showNewsletter={false} />

      <OrientationConsultModal
        open={consultOpen}
        onClose={() => setConsultOpen(false)}
        titleId="vac-consult-title"
        title="¿Tienes dudas sobre las vacunas de tu mascota?"
        reason="Calendario de vacunación"
        source="blog-vacunacion"
        promptLabel="Cuéntanos la edad y especie de tu mascota"
        placeholder="Ej. Cachorro de 3 meses, quiero confirmar su siguiente refuerzo..."
        successMessage="¡Listo! Recibimos tu consulta sobre el calendario de vacunación y te enviamos la confirmación con tu código de seguimiento."
      />
    </div>
  );
}

const despRelatedArticles = [
  {
    image: "blog-2.png",
    title: "Calendario de vacunación",
    subtitle: "Cada cuánto y qué producto usar.",
    href: "/aprende/blogs/calendario-de-vacunacion",
  },
  {
    image: "blog-4.png",
    title: "Chequeos generales",
    subtitle: "Con qué frecuencia llevarlo al veterinario.",
    href: "/aprende/blogs",
  },
  {
    image: "blog-3.png",
    title: "Esterilización o castración",
    subtitle: "Edad ideal y cuidados postoperatorios.",
    href: "/aprende/blogs",
  },
];

function DesparasitacionBlogPage({
  cartCount,
  onCartOpen,
}: {
  cartCount: number;
  onCartOpen: () => void;
}) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [consultOpen, setConsultOpen] = useState(false);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    const prevTitle = document.title;
    document.title = "Desparasitación interna y externa para tu mascota | ApuraPet";
    return () => {
      window.clearTimeout(timer);
      document.title = prevTitle;
    };
  }, []);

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

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );

    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="page vac-page desp-page" ref={pageRef}>
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />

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
          <span className="blogs-breadcrumb-parent">Aprende</span>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <a href="/aprende/blogs" onClick={(event) => navigateTo(event, "/aprende/blogs")}>
            Blogs
          </a>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="blogs-breadcrumb-current" aria-current="page">
            Desparasitación interna y externa
          </span>
        </nav>
      </div>

      <section className="vac-hero" aria-label="Introducción al artículo">
        <div className="vac-hero-copy">
          <span className="vac-pill">Salud y prevención</span>
          <h1 className="vac-title-enter">Desparasitación interna y externa para tu mascota</h1>
          <p>
            Elimina y previene parásitos internos (como lombrices) y externos (como pulgas,
            garrapatas y ácaros), protegiendo su salud y la de toda la familia.
          </p>
          <div className="vac-meta">
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <path
                  d="M9.5 14.5L11.2 16.2L14.8 12.6"
                  stroke="#024E33"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              6 min de lectura
            </span>
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <circle cx="12" cy="14.5" r="2.2" fill="#024E33" />
              </svg>
              Actualizado: 25 nov. 2026
            </span>
          </div>
        </div>
        <div className="vac-hero-media">
          <img
            src={`${A}/blog-desparasitacion-hero.png`}
            alt="Veterinaria aplicando desparasitante oral a un gato"
          />
        </div>
      </section>

      <main className="vac-layout">
        <article className="vac-article-col">
          <section className="vac-why-row vac-reveal">
            <div className="vac-why-copy">
              <h2>¿Por qué es importante desparasitar a mi mascota?</h2>
              <p>
                Los parásitos pueden causar desde molestias leves hasta enfermedades graves, e
                incluso contagiarse a las personas. Desparasitar de forma regular mantiene a tu
                mascota sana, activa y protegida.
              </p>
            </div>
            <aside className="vac-benefit-box" aria-label="Beneficio principal">
              <svg width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
                <path
                  d="M21 3L5 9.6V22.4C5 32.8 11.8 41.3 21 44C30.2 41.3 37 32.8 37 22.4V9.6L21 3Z"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.5 23.2L19 27.7L28 18.7"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p>
                Una mascota libre de parásitos tiene más energía, mejor salud y mayor calidad de
                vida.
              </p>
            </aside>
          </section>

          <section className="desp-diff-section">
            <div className="vac-reveal">
              <h2>¿Cuál es la diferencia?</h2>
            </div>
            <div className="desp-diff-grid">
              <section
                className="vac-species-card vac-dogs desp-diff-card vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
                aria-label="Desparasitación interna"
              >
                <div className="desp-diff-head">
                  <svg width="56" height="48" viewBox="0 0 56 48" fill="none" aria-hidden="true">
                    <path
                      d="M11 33C11 26 17.5 24 22.5 27.5C27.5 31 32 23 36.5 20.5C41 18 45.5 20 46 24.5C46.5 29 41.5 33 36.5 34.5C30 36.5 27.5 40 20.5 39C14.5 38.2 11 36.5 11 33Z"
                      fill="#E4592C"
                    />
                    <circle cx="41.5" cy="24" r="1.7" fill="#FFDCD0" />
                    <path d="M18 32L20 35.5M26 30L28 33.5M34 25L36 28.5" stroke="#FFDCD0" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                  <h3>Desparasitación interna</h3>
                </div>
                <p className="desp-diff-desc">
                  Elimina y previene parásitos que viven dentro del organismo, como lombrices,
                  tenias y giardias.
                </p>
                <div className="desp-benefits-box">
                  <span className="desp-benefits-pill">Beneficios</span>
                  <ul>
                    <li>Mejora la digestión.</li>
                    <li>Previene la pérdida de peso.</li>
                    <li>Evita enfermedades más graves.</li>
                  </ul>
                </div>
              </section>

              <section
                className="vac-species-card vac-cats desp-diff-card vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
                aria-label="Desparasitación externa"
              >
                <div className="desp-diff-head">
                  <svg width="52" height="52" viewBox="0 0 52 52" fill="none" aria-hidden="true">
                    <ellipse cx="26" cy="29" rx="10" ry="12.5" fill="#2E87C8" />
                    <circle cx="26" cy="14.5" r="5" fill="#2E87C8" />
                    <path
                      d="M22.5 10.5L19 6.5M29.5 10.5L33 6.5M17 22L10 18.5M16 29L8.5 29.5M17.5 36.5L11 41.5M35 22L42 18.5M36 29L43.5 29.5M34.5 36.5L41 41.5"
                      stroke="#2E87C8"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <h3>Desparasitación externa</h3>
                </div>
                <p className="desp-diff-desc">
                  Elimina y previene parásitos que viven en la piel y el pelaje, como pulgas,
                  garrapatas y ácaros.
                </p>
                <div className="desp-benefits-box">
                  <span className="desp-benefits-pill">Beneficios</span>
                  <ul>
                    <li>Evita picazón y alergias.</li>
                    <li>Previene la transmisión de enfermedades.</li>
                    <li>Protege su piel y pelaje.</li>
                  </ul>
                </div>
              </section>
            </div>
          </section>

          <section className="desp-freq-section">
            <div className="vac-reveal">
              <h2>¿Cada cuánto debo desparasitar a mi mascota?</h2>
              <p>
                La frecuencia puede variar según su edad, estilo de vida y entorno. Sigue esta guía
                general:
              </p>
            </div>
            <div className="desp-freq-list">
              <div
                className="desp-freq-card vac-dogs vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
              >
                <div className="desp-freq-species">
                  <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#E4592C" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#E4592C" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#E4592C" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#E4592C" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#E4592C"
                    />
                  </svg>
                  <span>Perros</span>
                </div>
                <div className="desp-freq-values">
                  <p>Interna: cada 3 meses.</p>
                  <p>Externa: cada 1 mes.</p>
                </div>
              </div>

              <div
                className="desp-freq-card vac-cats vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
              >
                <div className="desp-freq-species">
                  <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#2E87C8" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#2E87C8" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#2E87C8" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#2E87C8" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#2E87C8"
                    />
                  </svg>
                  <span>Gatos</span>
                </div>
                <div className="desp-freq-values">
                  <p>Interna: cada 3 meses.</p>
                  <p>Externa: cada 1 mes.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="vac-tip-card vac-reveal" aria-label="Tip ApuraPet">
            <img src={`${A}/e8c7c.png`} alt="" />
            <strong>Tip ApuraPet</strong>
            <p>
              Combina la desparasitación interna y externa para una protección completa durante todo
              el año.
            </p>
          </section>
        </article>

        <aside className="vac-sidebar" aria-label="Artículos relacionados y orientación">
          <div className="vac-related-block">
            <h2 className="vac-reveal">Artículos relacionados</h2>
            <div className="vac-related-list">
              {despRelatedArticles.map((item, index) => (
                <a
                  className="vac-related-card vac-reveal"
                  style={{ "--reveal-delay": `${index * 95}ms` } as React.CSSProperties}
                  href={item.href}
                  onClick={(event) => navigateTo(event, item.href)}
                  key={item.title}
                >
                  <img src={`${A}/${item.image}`} alt={item.title} />
                  <div className="vac-related-copy">
                    <h3>{item.title}</h3>
                    <p>{item.subtitle}</p>
                  </div>
                  <span className="vac-related-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div
            className="vac-consult-card vac-reveal"
            style={{ "--reveal-delay": "140ms" } as React.CSSProperties}
          >
            <svg width="46" height="40" viewBox="0 0 46 40" fill="none" aria-hidden="true">
              <path
                d="M23 30C23 30 23 14 23 7C27.5 11.5 28.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C23 30 18.5 21 23 7C18.5 11.5 17.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C15 27.5 10.5 21 11 12.5C17 14 21.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C31 27.5 35.5 21 35 12.5C29 14 24.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C14 31 8 27 6 20.5C12.5 20.5 18 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C32 31 38 27 40 20.5C33.5 20.5 28 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            </svg>
            <h3>¿No sabes qué antiparasitario es el ideal para tu mascota?</h3>
            <p>Te ayudamos a elegir la mejor opción según sus necesidades.</p>
            <button
              type="button"
              className="vac-consult-btn"
              onClick={() => {
                setConsultOpen(true);
              }}
            >
              Consultar ahora <span aria-hidden="true">→</span>
            </button>
          </div>
        </aside>
      </main>

      <div className="blogs-footer-wave" aria-hidden="true">
        <svg viewBox="0 0 1920 110" preserveAspectRatio="none">
          <path
            d="M0,44 C310,-6 690,82 1080,36 C1420,-4 1710,36 1920,58 L1920,110 L0,110 Z"
            fill="#E4592C"
          />
          <path
            d="M0,56 C330,10 700,88 1090,46 C1430,8 1720,44 1920,66 L1920,110 L0,110 Z"
            fill="#FEAC1D"
          />
          <path
            d="M0,68 C350,24 720,92 1100,56 C1440,22 1730,52 1920,76 L1920,110 L0,110 Z"
            fill="#0B5C44"
          />
        </svg>
      </div>

      <Footer showNewsletter={false} />

      <OrientationConsultModal
        open={consultOpen}
        onClose={() => setConsultOpen(false)}
        titleId="desp-consult-title"
        title="¿No sabes qué antiparasitario es el ideal para tu mascota?"
        reason="Desparasitación interna y externa"
        source="blog-desparasitacion"
        promptLabel="Cuéntanos el peso, edad y especie de tu mascota"
        placeholder="Ej. Gato adulto de 4 kg, pasa tiempo en terraza..."
        successMessage="¡Listo! Recibimos tu consulta sobre desparasitación y te enviamos la confirmación con tu código de seguimiento."
      />
    </div>
  );
}

const estRelatedArticles = [
  {
    image: "blog-2.png",
    title: "Calendario de vacunación",
    subtitle: "Cada cuánto y qué producto usar.",
    href: "/aprende/blogs/calendario-de-vacunacion",
  },
  {
    image: "blog-4.png",
    title: "Chequeos generales",
    subtitle: "Con qué frecuencia llevarlo al veterinario.",
    href: "/aprende/blogs",
  },
  {
    image: "blog-5.png",
    title: "Cambios en el apetito o sed",
    subtitle: "Edad ideal y cuidados postoperatorios.",
    href: "/aprende/blogs",
  },
];

function EsterilizacionBlogPage({
  cartCount,
  onCartOpen,
}: {
  cartCount: number;
  onCartOpen: () => void;
}) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [consultOpen, setConsultOpen] = useState(false);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    const prevTitle = document.title;
    document.title = "Esterilización o castración | ApuraPet";
    return () => {
      window.clearTimeout(timer);
      document.title = prevTitle;
    };
  }, []);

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

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );

    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="page vac-page desp-page" ref={pageRef}>
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />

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
          <span className="blogs-breadcrumb-parent">Aprende</span>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <a href="/aprende/blogs" onClick={(event) => navigateTo(event, "/aprende/blogs")}>
            Blogs
          </a>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="blogs-breadcrumb-current" aria-current="page">
            Esterilización o castración
          </span>
        </nav>
      </div>

      <section className="vac-hero" aria-label="Introducción al artículo">
        <div className="vac-hero-copy">
          <span className="vac-pill">Salud y prevención</span>
          <h1 className="vac-title-enter">Esterilización o castración</h1>
          <p>
            Conoce los beneficios de esterilizar o castrar a tu perro o gato, cuándo hacerlo y qué
            cuidados necesita para llevar una vida saludable.
          </p>
          <div className="vac-meta">
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <path
                  d="M9.5 14.5L11.2 16.2L14.8 12.6"
                  stroke="#024E33"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              6 min de lectura
            </span>
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <circle cx="12" cy="14.5" r="2.2" fill="#024E33" />
              </svg>
              Actualizado: 25 nov. 2026
            </span>
          </div>
        </div>
        <div className="vac-hero-media">
          <img
            src={`${A}/blog-esterilizacion-hero.png`}
            alt="Veterinaria realizando un cuidado quirúrgico a un gato tranquilo"
          />
        </div>
      </section>

      <main className="vac-layout">
        <article className="vac-article-col">
          <section className="vac-why-row vac-reveal">
            <div className="vac-why-copy">
              <h2>¿Por qué es importante esterilizar a mi mascota?</h2>
              <p>
                La esterilización ayuda a prevenir enfermedades reproductivas, evitar camadas no
                planificadas y reducir ciertos comportamientos asociados a las hormonas sexuales.
                Además, contribuye a la tenencia responsable y al control de la sobrepoblación
                animal.
              </p>
            </div>
            <aside className="vac-benefit-box" aria-label="Beneficio principal">
              <svg width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
                <path
                  d="M21 3L5 9.6V22.4C5 32.8 11.8 41.3 21 44C30.2 41.3 37 32.8 37 22.4V9.6L21 3Z"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.5 23.2L19 27.7L28 18.7"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p>
                Esterilizar también es una forma de cuidar, proteger y demostrar amor por tu
                mascota.
              </p>
            </aside>
          </section>

          <section className="desp-diff-section">
            <div className="vac-reveal">
              <h2>¿Cuál es la diferencia?</h2>
            </div>
            <div className="desp-diff-grid">
              <section
                className="vac-species-card vac-dogs desp-diff-card vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
                aria-label="Esterilización"
              >
                <div className="desp-diff-head">
                  <svg width="48" height="44" viewBox="0 0 48 44" fill="none" aria-hidden="true">
                    <path
                      d="M24 39C24 39 7 28.4 7 15.8C7 10.2 11.4 6 16.8 6C20 6 22.8 7.6 24 10C25.2 7.6 28 6 31.2 6C36.6 6 41 10.2 41 15.8C41 28.4 24 39 24 39Z"
                      stroke="#E4592C"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12.5 21H18.5L21.5 16L25 25L28.5 19.5H35.5"
                      stroke="#E4592C"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="38.5" cy="10.5" r="5" fill="#FFDCD0" stroke="#E4592C" strokeWidth="2.4" />
                    <path d="M38.5 8.2V12.8M36.2 10.5H40.8" stroke="#E4592C" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                  <h3>Esterilización</h3>
                </div>
                <p className="desp-diff-desc">
                  Procedimiento que impide la reproducción. En hembras, suele realizarse mediante la
                  extracción de los ovarios, con o sin el útero.
                </p>
                <div className="desp-benefits-box">
                  <span className="desp-benefits-pill">Beneficios</span>
                  <ul>
                    <li>Evita embarazos no planificados.</li>
                    <li>Previene infecciones uterinas cuando se retiran los ovarios.</li>
                    <li>Puede reducir el riesgo de tumores mamarios.</li>
                  </ul>
                </div>
              </section>

              <section
                className="vac-species-card vac-cats desp-diff-card vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
                aria-label="Castración"
              >
                <div className="desp-diff-head">
                  <svg width="44" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
                    <path
                      d="M21 3L5 9.6V22.4C5 32.8 11.8 41.3 21 44C30.2 41.3 37 32.8 37 22.4V9.6L21 3Z"
                      stroke="#2E87C8"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M14.5 23.2L19 27.7L28 18.7"
                      stroke="#2E87C8"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <h3>Castración</h3>
                </div>
                <p className="desp-diff-desc">
                  Procedimiento que consiste en retirar las gónadas. En machos, se realiza mediante
                  la extracción de los testículos.
                </p>
                <div className="desp-benefits-box">
                  <span className="desp-benefits-pill">Beneficios</span>
                  <ul>
                    <li>Previene tumores testiculares.</li>
                    <li>Puede reducir el marcaje territorial.</li>
                    <li>Puede disminuir las escapadas por apareamiento.</li>
                  </ul>
                </div>
              </section>
            </div>
          </section>

          <section className="desp-freq-section">
            <div className="vac-reveal">
              <h2>¿Cuándo esterilizar o castrar a mi mascota?</h2>
              <p>
                La frecuencia puede variar según su edad, estilo de vida y entorno. Sigue esta guía
                general:
              </p>
            </div>
            <div className="desp-freq-list">
              <div
                className="desp-freq-card vac-dogs vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
              >
                <div className="desp-freq-species">
                  <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#E4592C" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#E4592C" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#E4592C" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#E4592C" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#E4592C"
                    />
                  </svg>
                  <span>Perros</span>
                </div>
                <div className="desp-freq-values">
                  <p>Entre los 6 y 18 meses, según su tamaño, raza y evaluación veterinaria.</p>
                </div>
              </div>

              <div
                className="desp-freq-card vac-cats vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
              >
                <div className="desp-freq-species">
                  <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#2E87C8" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#2E87C8" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#2E87C8" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#2E87C8" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#2E87C8"
                    />
                  </svg>
                  <span>Gatos</span>
                </div>
                <div className="desp-freq-values">
                  <p>Generalmente, entre los 4 y 6 meses, previa evaluación veterinaria.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="vac-tip-card vac-reveal" aria-label="Tip ApuraPet">
            <img src={`${A}/e8c7c.png`} alt="" />
            <strong>Tip ApuraPet</strong>
            <p>
              Después de la esterilización, adapta su alimentación y actividad física para ayudarle
              a mantener un peso saludable.
            </p>
          </section>
        </article>

        <aside className="vac-sidebar" aria-label="Artículos relacionados y orientación">
          <div className="vac-related-block">
            <h2 className="vac-reveal">Artículos relacionados</h2>
            <div className="vac-related-list">
              {estRelatedArticles.map((item, index) => (
                <a
                  className="vac-related-card vac-reveal"
                  style={{ "--reveal-delay": `${index * 95}ms` } as React.CSSProperties}
                  href={item.href}
                  onClick={(event) => navigateTo(event, item.href)}
                  key={item.title}
                >
                  <img src={`${A}/${item.image}`} alt={item.title} />
                  <div className="vac-related-copy">
                    <h3>{item.title}</h3>
                    <p>{item.subtitle}</p>
                  </div>
                  <span className="vac-related-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div
            className="vac-consult-card vac-reveal"
            style={{ "--reveal-delay": "140ms" } as React.CSSProperties}
          >
            <svg width="46" height="40" viewBox="0 0 46 40" fill="none" aria-hidden="true">
              <path
                d="M23 30C23 30 23 14 23 7C27.5 11.5 28.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C23 30 18.5 21 23 7C18.5 11.5 17.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C15 27.5 10.5 21 11 12.5C17 14 21.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C31 27.5 35.5 21 35 12.5C29 14 24.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C14 31 8 27 6 20.5C12.5 20.5 18 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C32 31 38 27 40 20.5C33.5 20.5 28 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            </svg>
            <h3>¿No sabes cuándo esterilizar a tu mascota?</h3>
            <p>Nuestros veterinarios pueden orientarte para elegir el momento adecuado.</p>
            <button
              type="button"
              className="vac-consult-btn"
              onClick={() => {
                setConsultOpen(true);
              }}
            >
              Consultar ahora <span aria-hidden="true">→</span>
            </button>
          </div>
        </aside>
      </main>

      <div className="blogs-footer-wave" aria-hidden="true">
        <svg viewBox="0 0 1920 110" preserveAspectRatio="none">
          <path
            d="M0,44 C310,-6 690,82 1080,36 C1420,-4 1710,36 1920,58 L1920,110 L0,110 Z"
            fill="#E4592C"
          />
          <path
            d="M0,56 C330,10 700,88 1090,46 C1430,8 1720,44 1920,66 L1920,110 L0,110 Z"
            fill="#FEAC1D"
          />
          <path
            d="M0,68 C350,24 720,92 1100,56 C1440,22 1730,52 1920,76 L1920,110 L0,110 Z"
            fill="#0B5C44"
          />
        </svg>
      </div>

      <Footer showNewsletter={false} />

      <OrientationConsultModal
        open={consultOpen}
        onClose={() => setConsultOpen(false)}
        titleId="est-consult-title"
        title="¿No sabes cuándo esterilizar a tu mascota?"
        reason="Esterilización o castración"
        source="blog-esterilizacion"
        promptLabel="Cuéntanos la edad, raza y especie de tu mascota"
        placeholder="Ej. Perro mestizo de 7 meses, quiero saber el momento adecuado..."
        successMessage="¡Listo! Recibimos tu consulta sobre esterilización o castración y te enviamos la confirmación con tu código de seguimiento."
      />
    </div>
  );
}

const chequeosRelatedArticles = [
  {
    image: "blog-2.png",
    title: "Calendario de vacunación",
    subtitle: "Qué vacunas necesita y cuándo reforzarlas.",
    href: "/aprende/blogs/calendario-de-vacunacion",
  },
  {
    image: "blog-1.png",
    title: "Desparasitación interna y externa",
    subtitle: "Cuándo y cómo prevenir parásitos.",
    href: "/aprende/blogs/desparasitacion-interna-y-externa",
  },
  {
    image: "blog-5.png",
    title: "Cambios en el apetito o sed",
    subtitle: "Señales de alerta en su alimentación e hidratación.",
    href: "/aprende/blogs",
  },
];

function ChequeosBlogPage({
  cartCount,
  onCartOpen,
}: {
  cartCount: number;
  onCartOpen: () => void;
}) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [consultOpen, setConsultOpen] = useState(false);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    const prevTitle = document.title;
    document.title = "Chequeos generales para tu mascota | ApuraPet";
    return () => {
      window.clearTimeout(timer);
      document.title = prevTitle;
    };
  }, []);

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

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );

    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="page vac-page desp-page" ref={pageRef}>
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />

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
          <span className="blogs-breadcrumb-parent">Aprende</span>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <a href="/aprende/blogs" onClick={(event) => navigateTo(event, "/aprende/blogs")}>
            Blogs
          </a>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="blogs-breadcrumb-current" aria-current="page">
            Chequeos generales
          </span>
        </nav>
      </div>

      <section className="vac-hero" aria-label="Introducción al artículo">
        <div className="vac-hero-copy">
          <span className="vac-pill">Salud y prevención</span>
          <h1 className="vac-title-enter">Chequeos generales para tu mascota</h1>
          <p>
            Conoce qué revisiones necesita tu perro o gato, cada cuánto acudir al veterinario y
            cómo prevenir enfermedades para garantizar su bienestar.
          </p>
          <div className="vac-meta">
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <path
                  d="M9.5 14.5L11.2 16.2L14.8 12.6"
                  stroke="#024E33"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              6 min de lectura
            </span>
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <circle cx="12" cy="14.5" r="2.2" fill="#024E33" />
              </svg>
              Actualizado: 25 nov. 2026
            </span>
          </div>
        </div>
        <div className="vac-hero-media">
          <img
            src={`${A}/blog-chequeos-hero.png`}
            alt="Veterinaria examinando con estetoscopio a un perro golden retriever"
          />
        </div>
      </section>

      <main className="vac-layout">
        <article className="vac-article-col">
          <section className="vac-why-row vac-reveal">
            <div className="vac-why-copy">
              <h2>¿Por qué son importantes los chequeos generales?</h2>
              <p>
                Las revisiones veterinarias permiten detectar enfermedades a tiempo, evaluar el
                desarrollo de tu mascota y prevenir complicaciones. Aunque parezca saludable, puede
                presentar problemas que no son visibles a simple vista.
              </p>
            </div>
            <aside className="vac-benefit-box" aria-label="Beneficio principal">
              <svg width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
                <path
                  d="M21 3L5 9.6V22.4C5 32.8 11.8 41.3 21 44C30.2 41.3 37 32.8 37 22.4V9.6L21 3Z"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.5 23.2L19 27.7L28 18.7"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p>
                Un chequeo a tiempo puede marcar la diferencia en la salud y calidad de vida de tu
                mascota.
              </p>
            </aside>
          </section>

          <section className="desp-diff-section">
            <div className="vac-reveal">
              <h2>¿Cuál es la diferencia?</h2>
            </div>
            <div className="desp-diff-grid">
              <section
                className="vac-species-card vac-dogs desp-diff-card vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
                aria-label="Evaluación física"
              >
                <div className="desp-diff-head">
                  <svg width="48" height="44" viewBox="0 0 48 44" fill="none" aria-hidden="true">
                    <path
                      d="M24 39C24 39 7 28.4 7 15.8C7 10.2 11.4 6 16.8 6C20 6 22.8 7.6 24 10C25.2 7.6 28 6 31.2 6C36.6 6 41 10.2 41 15.8C41 28.4 24 39 24 39Z"
                      stroke="#E4592C"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12.5 21H18.5L21.5 16L25 25L28.5 19.5H35.5"
                      stroke="#E4592C"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="38.5" cy="10.5" r="5" fill="#FFDCD0" stroke="#E4592C" strokeWidth="2.4" />
                    <path d="M38.5 8.2V12.8M36.2 10.5H40.8" stroke="#E4592C" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                  <h3>Evaluación física</h3>
                </div>
                <p className="desp-diff-desc">
                  Revisión del estado general de tu mascota para identificar posibles problemas de
                  salud.
                </p>
                <div className="desp-benefits-box">
                  <span className="desp-benefits-pill">Beneficios</span>
                  <ul>
                    <li>Peso y condición corporal.</li>
                    <li>Ojos, oídos y dientes.</li>
                    <li>Piel y pelaje.</li>
                  </ul>
                </div>
              </section>

              <section
                className="vac-species-card vac-cats desp-diff-card vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
                aria-label="Control preventivo"
              >
                <div className="desp-diff-head">
                  <svg width="44" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
                    <path
                      d="M21 3L5 9.6V22.4C5 32.8 11.8 41.3 21 44C30.2 41.3 37 32.8 37 22.4V9.6L21 3Z"
                      stroke="#2E87C8"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M14.5 23.2L19 27.7L28 18.7"
                      stroke="#2E87C8"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <h3>Control preventivo</h3>
                </div>
                <p className="desp-diff-desc">
                  Seguimiento de su salud para prevenir enfermedades y mantener sus cuidados al día.
                </p>
                <div className="desp-benefits-box">
                  <span className="desp-benefits-pill">Beneficios</span>
                  <ul>
                    <li>Control de vacunas.</li>
                    <li>Control de desparasitación.</li>
                    <li>Evaluación nutricional.</li>
                    <li>Análisis según sus necesidades.</li>
                  </ul>
                </div>
              </section>
            </div>
          </section>

          <section className="desp-freq-section">
            <div className="vac-reveal">
              <h2>¿Cada cuánto debo llevar a mi mascota al veterinario?</h2>
              <p>La frecuencia de los chequeos depende de su edad, estado de salud y etapa de vida.</p>
            </div>
            <div className="desp-freq-list">
              <div
                className="desp-freq-card vac-dogs vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
              >
                <div className="desp-freq-species">
                  <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#E4592C" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#E4592C" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#E4592C" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#E4592C" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#E4592C"
                    />
                  </svg>
                  <span>Perros</span>
                </div>
                <div className="desp-freq-values">
                  <p>
                    <strong>Cachorros:</strong> cada 3–4 semanas durante su vacunación inicial.
                  </p>
                  <p>
                    <strong>Adultos:</strong> al menos una vez al año.
                  </p>
                  <p>
                    <strong>Mayores:</strong> cada 6 meses.
                  </p>
                </div>
              </div>

              <div
                className="desp-freq-card vac-cats vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
              >
                <div className="desp-freq-species">
                  <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#2E87C8" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#2E87C8" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#2E87C8" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#2E87C8" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#2E87C8"
                    />
                  </svg>
                  <span>Gatos</span>
                </div>
                <div className="desp-freq-values">
                  <p>
                    <strong>Cachorros:</strong> cada 3–4 semanas durante su vacunación inicial.
                  </p>
                  <p>
                    <strong>Adultos:</strong> al menos una vez al año.
                  </p>
                  <p>
                    <strong>Mayores:</strong> cada 6 meses.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="vac-tip-card vac-reveal" aria-label="Tip ApuraPet">
            <img src={`${A}/e8c7c.png`} alt="" />
            <strong>Tip ApuraPet</strong>
            <p>
              Antes del chequeo, anota cualquier cambio que hayas notado en el apetito, la energía
              o el comportamiento de tu mascota para comentarlo con tu veterinario.
            </p>
          </section>
        </article>

        <aside className="vac-sidebar" aria-label="Artículos relacionados y orientación">
          <div className="vac-related-block">
            <h2 className="vac-reveal">Artículos relacionados</h2>
            <div className="vac-related-list">
              {chequeosRelatedArticles.map((item, index) => (
                <a
                  className="vac-related-card vac-reveal"
                  style={{ "--reveal-delay": `${index * 95}ms` } as React.CSSProperties}
                  href={item.href}
                  onClick={(event) => navigateTo(event, item.href)}
                  key={item.title}
                >
                  <img src={`${A}/${item.image}`} alt={item.title} />
                  <div className="vac-related-copy">
                    <h3>{item.title}</h3>
                    <p>{item.subtitle}</p>
                  </div>
                  <span className="vac-related-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div
            className="vac-consult-card vac-reveal"
            style={{ "--reveal-delay": "140ms" } as React.CSSProperties}
          >
            <svg width="46" height="40" viewBox="0 0 46 40" fill="none" aria-hidden="true">
              <path
                d="M23 30C23 30 23 14 23 7C27.5 11.5 28.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C23 30 18.5 21 23 7C18.5 11.5 17.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C15 27.5 10.5 21 11 12.5C17 14 21.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C31 27.5 35.5 21 35 12.5C29 14 24.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C14 31 8 27 6 20.5C12.5 20.5 18 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C32 31 38 27 40 20.5C33.5 20.5 28 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            </svg>
            <h3>¿Hace cuánto no revisan la salud de tu mascota?</h3>
            <p>
              Nuestros veterinarios pueden orientarte sobre los controles que necesita en cada etapa
              de su vida.
            </p>
            <button
              type="button"
              className="vac-consult-btn"
              onClick={() => {
                setConsultOpen(true);
              }}
            >
              Consultar ahora <span aria-hidden="true">→</span>
            </button>
          </div>
        </aside>
      </main>

      <div className="blogs-footer-wave" aria-hidden="true">
        <svg viewBox="0 0 1920 110" preserveAspectRatio="none">
          <path
            d="M0,44 C310,-6 690,82 1080,36 C1420,-4 1710,36 1920,58 L1920,110 L0,110 Z"
            fill="#E4592C"
          />
          <path
            d="M0,56 C330,10 700,88 1090,46 C1430,8 1720,44 1920,66 L1920,110 L0,110 Z"
            fill="#FEAC1D"
          />
          <path
            d="M0,68 C350,24 720,92 1100,56 C1440,22 1730,52 1920,76 L1920,110 L0,110 Z"
            fill="#0B5C44"
          />
        </svg>
      </div>

      <Footer showNewsletter={false} />

      <OrientationConsultModal
        open={consultOpen}
        onClose={() => setConsultOpen(false)}
        titleId="chequeos-consult-title"
        title="¿Hace cuánto no revisan la salud de tu mascota?"
        reason="Chequeos generales"
        source="blog-chequeos"
        promptLabel="Cuéntanos la edad y especie de tu mascota"
        placeholder="Ej. Perro adulto de 6 años, queremos agendar su control anual..."
        successMessage="¡Listo! Recibimos tu consulta sobre chequeos generales y te enviamos la confirmación con tu código de seguimiento."
      />
    </div>
  );
}

type BlogCardIconKind =
  | "utensils"
  | "droplet"
  | "bowl"
  | "heart-pulse"
  | "bath"
  | "sparkles"
  | "toothbrush"
  | "tooth-plus"
  | "ear"
  | "eye";

type BlogCompareCard = {
  icon: BlogCardIconKind;
  title: string;
  description: string;
  pill: string;
  items: string[];
};

type BlogSpeciesLine = {
  label?: string;
  text: string;
};

type BlogDetailConfig = {
  slug: string;
  category: string;
  title: string;
  intro: string;
  readTime: string;
  updatedAt: string;
  whyHeading: string;
  whyText: string;
  benefitText: string;
  compareHeading: string;
  leftCard: BlogCompareCard;
  rightCard: BlogCompareCard;
  speciesHeading: string;
  dogsLines: BlogSpeciesLine[];
  catsLines: BlogSpeciesLine[];
  tipText: string;
  related: Array<{
    image: string;
    title: string;
    subtitle: string;
    href: string;
  }>;
  consultTitle: string;
  consultSubtitle: string;
  consultSuccess: string;
  consultPromptLabel: string;
  consultPlaceholder: string;
};

function BlogCompareIcon({ kind, color }: { kind: BlogCardIconKind; color: string }) {
  if (kind === "utensils") {
    return (
      <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
        <path
          d="M11 8V19C11 21.8 13.2 24 16 24C18.8 24 21 21.8 21 19V8M16 8V38"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 8C28.8 8 26.5 11.4 26.5 16.5C26.5 20.5 28.4 23.2 31.5 24V38"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M32 8V24" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "droplet") {
    return (
      <svg width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
        <path
          d="M21 5C21 5 9 19.6 9 28.5C9 35.4 14.4 41 21 41C27.6 41 33 35.4 33 28.5C33 19.6 21 5 21 5Z"
          fill={color}
        />
        <path
          d="M15.5 29.5C15.5 32.8 17.8 35.2 20.8 35.8"
          stroke="#E8F5FE"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === "bowl") {
    return (
      <svg width="48" height="46" viewBox="0 0 48 46" fill="none" aria-hidden="true">
        <path
          d="M17 10C17 7.8 18.8 6 20 6M24 9C24 6.8 25.8 5 27 5M31 10C31 7.8 32.8 6 34 6"
          stroke={color}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M10 23C10 18.2 16.2 15 24 15C31.8 15 38 18.2 38 23"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M7 24H41L37.5 36.5C37 38.2 35.4 39.5 33.5 39.5H14.5C12.6 39.5 11 38.2 10.5 36.5L7 24Z"
          fill={color}
        />
        <path
          d="M21.8 29.2C21.8 28 22.8 27 24 27C25.2 27 26.2 28 26.2 29.2C26.2 30.8 24 32.5 24 32.5C24 32.5 21.8 30.8 21.8 29.2Z"
          fill="#FFF1EC"
        />
      </svg>
    );
  }
  if (kind === "heart-pulse") {
    return (
      <svg width="48" height="44" viewBox="0 0 48 44" fill="none" aria-hidden="true">
        <path
          d="M24 39C24 39 7 28.4 7 15.8C7 10.2 11.4 6 16.8 6C20 6 22.8 7.6 24 10C25.2 7.6 28 6 31.2 6C36.6 6 41 10.2 41 15.8C41 28.4 24 39 24 39Z"
          stroke={color}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 21H18.5L21.5 16L25 25L28.5 19.5H35.5"
          stroke={color}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="38.5" cy="10.5" r="5" fill="#E8F5FE" stroke={color} strokeWidth="2.4" />
        <path d="M38.5 8.2V12.8M36.2 10.5H40.8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "bath") {
    return (
      <svg width="48" height="46" viewBox="0 0 48 46" fill="none" aria-hidden="true">
        <circle cx="22" cy="12" r="3" fill={color} />
        <circle cx="30" cy="9" r="2.2" fill={color} />
        <circle cx="36" cy="14" r="3.4" fill={color} />
        <path
          d="M12 22V14C12 10.7 14.7 8 18 8C19.8 8 21.4 8.8 22.5 10"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M7 23H41V27C41 33 36.2 37.5 30.2 37.5H17.8C11.8 37.5 7 33 7 27V23Z"
          fill={color}
        />
        <path d="M14 37.5L12 41M34 37.5L36 41" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "sparkles") {
    return (
      <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
        <path
          d="M21 7L24.2 16.8L34 20L24.2 23.2L21 33L17.8 23.2L8 20L17.8 16.8L21 7Z"
          stroke={color}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M35 28L36.8 32.2L41 34L36.8 35.8L35 40L33.2 35.8L29 34L33.2 32.2L35 28Z"
          fill={color}
        />
        <path
          d="M35 8L36.3 11.2L39.5 12.5L36.3 13.8L35 17L33.7 13.8L30.5 12.5L33.7 11.2L35 8Z"
          fill={color}
        />
      </svg>
    );
  }
  if (kind === "toothbrush") {
    return (
      <svg width="48" height="46" viewBox="0 0 48 46" fill="none" aria-hidden="true">
        <path
          d="M11 36L29.5 17.5M23.5 16L29.5 10L38 18.5L32 24.5"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M26 13.5L34.5 22"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M14 11L15.4 14.6L19 16L15.4 17.4L14 21L12.6 17.4L9 16L12.6 14.6L14 11Z"
          fill={color}
        />
        <circle cx="38" cy="30" r="2.3" fill={color} />
      </svg>
    );
  }
  if (kind === "tooth-plus") {
    return (
      <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
        <path
          d="M15.5 8.5C11.2 8.5 8.5 12.1 8.5 16.8C8.5 22.8 11.5 27.6 12.8 35.5C13.2 38 14.8 39 16.4 38.6C18.2 38.2 19.3 32.8 21.5 32.8C23.7 32.8 24.8 38.2 26.6 38.6C28.2 39 29.8 38 30.2 35.5C31.5 27.6 34.5 22.8 34.5 16.8C34.5 12.1 31.8 8.5 27.5 8.5C24.8 8.5 23.1 10 21.5 10C19.9 10 18.2 8.5 15.5 8.5Z"
          stroke={color}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="35.5" cy="13.5" r="6" fill="#E8F5FE" stroke={color} strokeWidth="2.6" />
        <path d="M35.5 10.6V16.4M32.6 13.5H38.4" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "ear") {
    return (
      <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
        <path
          d="M15 21C15 13.8 20.6 8.5 27.2 8.5C33.6 8.5 38 13.2 38 19.4C38 25.5 33.4 28.5 30.2 32.2C27.8 35 27 38.5 22.8 38.5C19.8 38.5 17.5 36.2 17.5 33.2"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21 21.5C21 17.5 24 14.5 27.4 14.5C30.4 14.5 32.5 16.8 32.5 19.8C32.5 23.2 28.8 24.8 26.8 27.8C25.6 29.6 23.2 29.8 22.4 28"
          stroke={color}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg width="48" height="46" viewBox="0 0 48 46" fill="none" aria-hidden="true">
      <path
        d="M5.5 23C9.6 15.2 16.4 11 24 11C31.6 11 38.4 15.2 42.5 23C38.4 30.8 31.6 35 24 35C16.4 35 9.6 30.8 5.5 23Z"
        stroke={color}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="23" r="6" stroke={color} strokeWidth="3" />
      <circle cx="24" cy="23" r="2.2" fill={color} />
    </svg>
  );
}

const extraBlogArticles: BlogDetailConfig[] = [
  {
    slug: "/aprende/blogs/cambios-en-el-apetito-o-sed",
    category: "Señales de alerta",
    title: "Cambios en el apetito o sed",
    intro:
      "Descubre qué pueden indicar los cambios en los hábitos de alimentación e hidratación de tu perro o gato y cuándo es necesario acudir al veterinario.",
    readTime: "5 min de lectura",
    updatedAt: "Actualizado: 25 nov. 2026",
    whyHeading: "¿Por qué es importante prestar atención a estos cambios?",
    whyText:
      "El apetito y la sed son indicadores del estado de salud de tu mascota. Un aumento o disminución repentina puede estar relacionado con el estrés, cambios en su rutina o problemas de salud que requieren atención veterinaria.",
    benefitText:
      "Conocer los hábitos de tu mascota te permite identificar a tiempo cuando algo no está bien.",
    compareHeading: "¿Cuál es la diferencia?",
    leftCard: {
      icon: "utensils",
      title: "Cambios en el apetito",
      description:
        "Alteraciones en la cantidad o frecuencia con la que tu mascota consume sus alimentos.",
      pill: "Señales de alerta",
      items: [
        "Pérdida de apetito.",
        "Hambre excesiva.",
        "Rechazo de su comida habitual.",
        "Dificultad para masticar.",
      ],
    },
    rightCard: {
      icon: "droplet",
      title: "Cambios en la sed",
      description: "Variaciones en la cantidad de agua que consume tu mascota durante el día.",
      pill: "Señales de alerta",
      items: [
        "Consumo excesivo de agua.",
        "Disminución del consumo de agua.",
        "Aumento de la frecuencia urinaria.",
        "Encías secas o pegajosas.",
      ],
    },
    speciesHeading: "¿Cuáles pueden ser las causas?",
    dogsLines: [
      {
        text: "Estrés, problemas digestivos, enfermedades dentales, diabetes o problemas renales.",
      },
    ],
    catsLines: [
      {
        text: "Cambios en su entorno, problemas dentales, enfermedades renales, diabetes o alteraciones tiroideas.",
      },
    ],
    tipText:
      "Mantén siempre agua fresca a su alcance y observa cuánto come y bebe diariamente. Los pequeños cambios pueden ser grandes señales.",
    related: [
      {
        image: "blog-2.png",
        title: "Calendario de vacunación",
        subtitle: "Qué vacunas necesita y cuándo reforzarlas.",
        href: "/aprende/blogs/calendario-de-vacunacion",
      },
      {
        image: "blog-1.png",
        title: "Desparasitación interna y externa",
        subtitle: "Cuándo y cómo prevenir parásitos.",
        href: "/aprende/blogs/desparasitacion-interna-y-externa",
      },
      {
        image: "blog-6.png",
        title: "Problemas digestivos",
        subtitle: "Conoce sus posibles causas y señales.",
        href: "/aprende/blogs/problemas-digestivos",
      },
    ],
    consultTitle: "¿Tu mascota ha cambiado sus hábitos de alimentación o hidratación?",
    consultSubtitle:
      "Nuestros veterinarios pueden orientarte para identificar posibles causas y cuidar su bienestar.",
    consultSuccess:
      "¡Listo! Recibimos tu consulta sobre alimentación o hidratación y un médico veterinario de ApuraPet te orientará muy pronto.",
    consultPromptLabel: "Cuéntanos qué cambios notaste en tu mascota",
    consultPlaceholder:
      "Ej. Mi gato toma mucha más agua desde hace dos días y come menos...",
  },
  {
    slug: "/aprende/blogs/problemas-digestivos",
    category: "Señales de alerta",
    title: "Problemas digestivos",
    intro:
      "Aprende a identificar los problemas digestivos más comunes en perros y gatos, sus posibles causas y cuándo es necesario acudir al veterinario.",
    readTime: "5 min de lectura",
    updatedAt: "Actualizado: 25 nov. 2026",
    whyHeading: "¿Por qué es importante cuidar su salud digestiva?",
    whyText:
      "El sistema digestivo permite que tu mascota absorba los nutrientes necesarios para mantenerse sana. Las alteraciones digestivas pueden afectar su energía, hidratación y bienestar, además de ser señales de una enfermedad.",
    benefitText:
      "Una buena salud digestiva favorece la nutrición, fortalece las defensas y mejora la calidad de vida de tu mascota.",
    compareHeading: "¿Cuál es la diferencia?",
    leftCard: {
      icon: "bowl",
      title: "Problemas estomacales",
      description:
        "Alteraciones que afectan al estómago y dificultan la digestión de los alimentos.",
      pill: "Señales de alerta",
      items: [
        "Vómitos frecuentes.",
        "Náuseas y salivación excesiva.",
        "Pérdida de apetito.",
        "Dolor abdominal.",
      ],
    },
    rightCard: {
      icon: "heart-pulse",
      title: "Problemas intestinales",
      description:
        "Alteraciones que afectan el funcionamiento del intestino y la absorción de nutrientes.",
      pill: "Señales de alerta",
      items: [
        "Diarrea.",
        "Estreñimiento.",
        "Gases excesivos.",
        "Cambios en las heces.",
      ],
    },
    speciesHeading: "¿Cuáles pueden ser las causas?",
    dogsLines: [
      {
        text: "Cambios bruscos en la dieta, ingesta de alimentos inadecuados u objetos, parásitos, infecciones o alergias alimentarias.",
      },
    ],
    catsLines: [
      {
        text: "Bolas de pelo, cambios de alimento, parásitos intestinales, estrés, intolerancias o enfermedades inflamatorias.",
      },
    ],
    tipText:
      "Realiza los cambios de alimento de forma gradual durante varios días y evita darle sobras caseras. Si los vómitos o la diarrea duran más de 24 horas o notas sangre, acude al veterinario.",
    related: [
      {
        image: "blog-2.png",
        title: "Calendario de vacunación",
        subtitle: "Qué vacunas necesita y cuándo reforzarlas.",
        href: "/aprende/blogs/calendario-de-vacunacion",
      },
      {
        image: "blog-1.png",
        title: "Desparasitación interna y externa",
        subtitle: "Cuándo y cómo prevenir parásitos.",
        href: "/aprende/blogs/desparasitacion-interna-y-externa",
      },
      {
        image: "blog-5.png",
        title: "Cambios en el apetito o sed",
        subtitle: "Señales de alerta en su alimentación e hidratación.",
        href: "/aprende/blogs/cambios-en-el-apetito-o-sed",
      },
    ],
    consultTitle: "¿Tu mascota presenta vómitos, diarrea o malestar digestivo?",
    consultSubtitle:
      "Nuestros veterinarios pueden orientarte sobre sus posibles causas y qué medidas tomar.",
    consultSuccess:
      "¡Listo! Recibimos tu consulta digestiva y un médico veterinario de ApuraPet te responderá muy pronto.",
    consultPromptLabel: "Cuéntanos los síntomas y la edad de tu mascota",
    consultPlaceholder:
      "Ej. Cachorro de 5 meses con heces blandas desde ayer por la tarde...",
  },
  {
    slug: "/aprende/blogs/frecuencia-de-bano",
    category: "Higiene y cuidado",
    title: "Frecuencia de baño",
    intro:
      "Descubre cada cuánto debes bañar a tu perro o gato, qué cuidados necesita su piel y pelaje y cómo mantener una higiene adecuada sin afectar su salud.",
    readTime: "5 min de lectura",
    updatedAt: "Actualizado: 25 nov. 2026",
    whyHeading: "¿Por qué es importante una buena higiene?",
    whyText:
      "El baño ayuda a eliminar la suciedad, controlar los malos olores y mantener la piel y el pelaje saludables. Sin embargo, bañar a tu mascota con demasiada frecuencia puede eliminar sus aceites naturales y provocar irritación o resequedad.",
    benefitText:
      "Una buena higiene no significa más baños, sino los baños adecuados para las necesidades de tu mascota.",
    compareHeading: "¿Qué cuidados debes tener?",
    leftCard: {
      icon: "bath",
      title: "Durante el baño",
      description: "Utiliza productos adecuados para proteger su piel y evitar irritaciones.",
      pill: "Recomendaciones",
      items: [
        "Utiliza champú veterinario.",
        "Usa agua tibia.",
        "Evita el contacto con ojos y oídos.",
        "Enjuaga completamente.",
      ],
    },
    rightCard: {
      icon: "sparkles",
      title: "Después del baño",
      description:
        "Completa su rutina de higiene para mantener su piel y pelaje en buen estado.",
      pill: "Recomendaciones",
      items: [
        "Seca bien todo su cuerpo.",
        "Cepilla suavemente su pelaje.",
        "Revisa si presenta irritaciones.",
        "Evita las corrientes de aire frío.",
      ],
    },
    speciesHeading: "¿Cada cuánto debo bañar a mi mascota?",
    dogsLines: [
      { label: "Pelaje corto:", text: "cada 4–8 semanas." },
      { label: "Pelaje largo:", text: "cada 3–6 semanas." },
      { label: "Piel sensible:", text: "según indicación veterinaria." },
    ],
    catsLines: [
      { label: "Pelaje corto:", text: "solo cuando sea necesario." },
      { label: "Pelaje largo:", text: "según sus necesidades de higiene." },
      { label: "Sin pelo:", text: "requieren una rutina de higiene especial." },
    ],
    tipText:
      "Cepilla a tu mascota antes del baño para retirar el pelo suelto y evitar nudos, y utiliza siempre un champú veterinario formulado para el pH de su piel.",
    related: [
      {
        image: "blog-2.png",
        title: "Calendario de vacunación",
        subtitle: "Qué vacunas necesita y cuándo reforzarlas.",
        href: "/aprende/blogs/calendario-de-vacunacion",
      },
      {
        image: "blog-1.png",
        title: "Desparasitación interna y externa",
        subtitle: "Cuándo y cómo prevenir parásitos.",
        href: "/aprende/blogs/desparasitacion-interna-y-externa",
      },
      {
        image: "blog-6.png",
        title: "Problemas digestivos",
        subtitle: "Conoce sus posibles causas y señales.",
        href: "/aprende/blogs/problemas-digestivos",
      },
    ],
    consultTitle: "¿No sabes cada cuánto bañar a tu mascota?",
    consultSubtitle:
      "Nuestros veterinarios pueden orientarte sobre la rutina de higiene más adecuada para ella.",
    consultSuccess:
      "¡Listo! Recibimos tu consulta sobre rutina de baño y un especialista de ApuraPet te orientará muy pronto.",
    consultPromptLabel: "Cuéntanos el tipo de pelaje y piel de tu mascota",
    consultPlaceholder:
      "Ej. Perro de pelo largo con piel sensible, quiero elegir el champú ideal...",
  },
  {
    slug: "/aprende/blogs/salud-dental",
    category: "Higiene y cuidado",
    title: "Salud dental",
    intro:
      "Descubre cómo cuidar los dientes y encías de tu perro o gato, prevenir enfermedades bucales e identificar señales que requieren atención veterinaria.",
    readTime: "5 min de lectura",
    updatedAt: "Actualizado: 25 nov. 2026",
    whyHeading: "¿Por qué es importante la salud dental?",
    whyText:
      "Una higiene bucal inadecuada puede provocar acumulación de sarro, mal aliento, inflamación de las encías y pérdida de dientes. Cuidar su salud dental ayuda a prevenir enfermedades y permite que tu mascota se alimente sin dolor ni molestias.",
    benefitText:
      "Una boca saludable significa menos molestias, una mejor alimentación y mayor calidad de vida.",
    compareHeading: "¿Qué cuidados dentales necesita?",
    leftCard: {
      icon: "toothbrush",
      title: "Cepillado en casa",
      description:
        "Rutina de limpieza que ayuda a prevenir la acumulación de placa bacteriana y sarro.",
      pill: "Recomendaciones",
      items: [
        "Cepilla sus dientes diariamente.",
        "Utiliza pasta dental veterinaria.",
        "Ofrece snacks dentales adecuados.",
        "Revisa sus dientes y encías.",
      ],
    },
    rightCard: {
      icon: "tooth-plus",
      title: "Limpieza dental profesional",
      description:
        "Procedimiento veterinario que permite eliminar el sarro y tratar problemas bucales.",
      pill: "Beneficios",
      items: [
        "Elimina la acumulación de sarro.",
        "Ayuda a prevenir enfermedades periodontales.",
        "Mejora la salud de las encías.",
        "Permite detectar lesiones dentales.",
      ],
    },
    speciesHeading: "¿Cada cuánto necesita cuidados dentales mi mascota?",
    dogsLines: [
      { label: "Cepillado:", text: "idealmente todos los días." },
      { label: "Revisión dental:", text: "al menos una vez al año." },
      { label: "Limpieza profesional:", text: "según evaluación veterinaria." },
    ],
    catsLines: [
      { label: "Cepillado:", text: "idealmente todos los días." },
      { label: "Revisión dental:", text: "al menos una vez al año." },
      { label: "Limpieza profesional:", text: "según evaluación veterinaria." },
    ],
    tipText:
      "Acostumbra a tu mascota al cepillado dental desde pequeña, de manera gradual y con refuerzos positivos. Nunca utilices pasta dental de uso humano, ya que algunos de sus ingredientes pueden ser tóxicos para ella.",
    related: [
      {
        image: "blog-2.png",
        title: "Calendario de vacunación",
        subtitle: "Qué vacunas necesita y cuándo reforzarlas.",
        href: "/aprende/blogs/calendario-de-vacunacion",
      },
      {
        image: "blog-1.png",
        title: "Desparasitación interna y externa",
        subtitle: "Cuándo y cómo prevenir parásitos.",
        href: "/aprende/blogs/desparasitacion-interna-y-externa",
      },
      {
        image: "blog-6.png",
        title: "Problemas digestivos",
        subtitle: "Conoce sus posibles causas y señales.",
        href: "/aprende/blogs/problemas-digestivos",
      },
    ],
    consultTitle: "¿Hace cuánto no revisas los dientes de tu mascota?",
    consultSubtitle:
      "Nuestros veterinarios pueden orientarte sobre los cuidados y tratamientos dentales que necesita.",
    consultSuccess:
      "¡Listo! Recibimos tu consulta sobre salud dental y un médico veterinario de ApuraPet te orientará muy pronto.",
    consultPromptLabel: "Cuéntanos la edad y estado dental de tu mascota",
    consultPlaceholder:
      "Ej. Perro de 4 años con mal aliento y sarro en los molares...",
  },
  {
    slug: "/aprende/blogs/limpieza-de-oidos-y-ojos",
    category: "Higiene y cuidado",
    title: "Limpieza de oídos y ojos",
    intro:
      "Aprende a limpiar correctamente los oídos y ojos de tu perro o gato, prevenir infecciones e identificar señales de alerta que puedan afectar su bienestar.",
    readTime: "5 min de lectura",
    updatedAt: "Actualizado: 25 nov. 2026",
    whyHeading: "¿Por qué es importante mantenerlos limpios?",
    whyText:
      "Los ojos y oídos son zonas sensibles que pueden acumular suciedad, secreciones y microorganismos. Una higiene adecuada ayuda a prevenir irritaciones, infecciones y molestias que afectan la calidad de vida de tu mascota.",
    benefitText:
      "Una rutina de higiene suave y constante ayuda a proteger sus sentidos y detectar problemas a tiempo.",
    compareHeading: "¿Cómo limpiar sus oídos y ojos?",
    leftCard: {
      icon: "ear",
      title: "Limpieza de oídos",
      description:
        "Ayuda a eliminar el exceso de cerumen y suciedad, reduciendo el riesgo de irritaciones e infecciones.",
      pill: "Recomendaciones",
      items: [
        "Utiliza un limpiador ótico veterinario.",
        "Limpia suavemente la zona visible.",
        "Mantén sus oídos secos.",
        "Evita introducir hisopos.",
      ],
    },
    rightCard: {
      icon: "eye",
      title: "Limpieza de ojos",
      description:
        "Ayuda a retirar legañas y secreciones acumuladas, manteniendo el contorno ocular limpio y protegido.",
      pill: "Recomendaciones",
      items: [
        "Utiliza suero fisiológico estéril.",
        "Limpia con una gasa suave.",
        "Usa una gasa diferente para cada ojo.",
        "Evita productos irritantes.",
      ],
    },
    speciesHeading: "¿Cada cuánto debo limpiar sus ojos y oídos?",
    dogsLines: [
      { label: "Oídos:", text: "revisión semanal y limpieza cuando sea necesario." },
      { label: "Ojos:", text: "revisión diaria y limpieza si presenta legañas." },
      { label: "Orejas caídas:", text: "requieren mayor vigilancia." },
    ],
    catsLines: [
      { label: "Oídos:", text: "revisión semanal y limpieza solo cuando sea necesario." },
      { label: "Ojos:", text: "revisión diaria y limpieza si presenta legañas." },
      {
        label: "Razas de cara plana:",
        text: "pueden necesitar cuidados oculares más frecuentes.",
      },
    ],
    tipText:
      "Limpia siempre el contorno de cada ojo con una gasa estéril distinta y nunca introduzcas hisopos en el canal auditivo. Si notas mal olor, enrojecimiento o secreción espesa, consulta al veterinario.",
    related: [
      {
        image: "blog-2.png",
        title: "Calendario de vacunación",
        subtitle: "Qué vacunas necesita y cuándo reforzarlas.",
        href: "/aprende/blogs/calendario-de-vacunacion",
      },
      {
        image: "blog-1.png",
        title: "Desparasitación interna y externa",
        subtitle: "Cuándo y cómo prevenir parásitos.",
        href: "/aprende/blogs/desparasitacion-interna-y-externa",
      },
      {
        image: "blog-6.png",
        title: "Problemas digestivos",
        subtitle: "Conoce sus posibles causas y señales.",
        href: "/aprende/blogs/problemas-digestivos",
      },
    ],
    consultTitle: "¿No sabes cómo limpiar los ojos y oídos de tu mascota?",
    consultSubtitle:
      "Nuestros veterinarios pueden orientarte sobre los productos y cuidados adecuados para proteger sus sentidos.",
    consultSuccess:
      "¡Listo! Recibimos tu consulta sobre higiene de ojos y oídos y un médico veterinario de ApuraPet te orientará muy pronto.",
    consultPromptLabel: "Cuéntanos qué síntomas o cuidados necesita tu mascota",
    consultPlaceholder:
      "Ej. Perro de orejas caídas que se rasca mucho una oreja tras el baño...",
  },
];

function BlogDetailPage({
  config,
  cartCount,
  onCartOpen,
}: {
  config: BlogDetailConfig;
  cartCount: number;
  onCartOpen: () => void;
}) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [consultOpen, setConsultOpen] = useState(false);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    const prevTitle = document.title;
    document.title = `${config.title} | ApuraPet`;
    return () => {
      window.clearTimeout(timer);
      document.title = prevTitle;
    };
  }, [config.title]);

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

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );

    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [config.slug]);

  return (
    <div className="page vac-page desp-page" ref={pageRef}>
      <Header cartCount={cartCount} onCartOpen={onCartOpen} />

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
          <span className="blogs-breadcrumb-parent">Aprende</span>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <a href="/aprende/blogs" onClick={(event) => navigateTo(event, "/aprende/blogs")}>
            Blogs
          </a>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="blogs-breadcrumb-current" aria-current="page">
            {config.title}
          </span>
        </nav>
      </div>

      <section className="vac-hero" aria-label="Introducción al artículo">
        <div className="vac-hero-copy">
          <span className="vac-pill">{config.category}</span>
          <h1 className="vac-title-enter">{config.title}</h1>
          <p>{config.intro}</p>
          <div className="vac-meta">
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <path
                  d="M9.5 14.5L11.2 16.2L14.8 12.6"
                  stroke="#024E33"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {config.readTime}
            </span>
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="17"
                  rx="2.5"
                  stroke="#024E33"
                  strokeWidth="1.8"
                />
                <path d="M8 2V6M16 2V6M3 9H21" stroke="#024E33" strokeWidth="1.8" />
                <circle cx="12" cy="14.5" r="2.2" fill="#024E33" />
              </svg>
              {config.updatedAt}
            </span>
          </div>
        </div>
        <div className="vac-hero-media">
          <img
            src={`${A}/blog-chequeos-hero.png`}
            alt="Veterinaria examinando con estetoscopio a un perro golden retriever"
          />
        </div>
      </section>

      <main className="vac-layout">
        <article className="vac-article-col">
          <section className="vac-why-row vac-reveal">
            <div className="vac-why-copy">
              <h2>{config.whyHeading}</h2>
              <p>{config.whyText}</p>
            </div>
            <aside className="vac-benefit-box" aria-label="Beneficio principal">
              <svg width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
                <path
                  d="M21 3L5 9.6V22.4C5 32.8 11.8 41.3 21 44C30.2 41.3 37 32.8 37 22.4V9.6L21 3Z"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.5 23.2L19 27.7L28 18.7"
                  stroke="#024E33"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p>{config.benefitText}</p>
            </aside>
          </section>

          <section className="desp-diff-section">
            <div className="vac-reveal">
              <h2>{config.compareHeading}</h2>
            </div>
            <div className="desp-diff-grid">
              <section
                className="vac-species-card vac-dogs desp-diff-card vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
                aria-label={config.leftCard.title}
              >
                <div className="desp-diff-head">
                  <BlogCompareIcon kind={config.leftCard.icon} color="#E4592C" />
                  <h3>{config.leftCard.title}</h3>
                </div>
                <p className="desp-diff-desc">{config.leftCard.description}</p>
                <div className="desp-benefits-box">
                  <span className="desp-benefits-pill">{config.leftCard.pill}</span>
                  <ul>
                    {config.leftCard.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </section>

              <section
                className="vac-species-card vac-cats desp-diff-card vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
                aria-label={config.rightCard.title}
              >
                <div className="desp-diff-head">
                  <BlogCompareIcon kind={config.rightCard.icon} color="#2E87C8" />
                  <h3>{config.rightCard.title}</h3>
                </div>
                <p className="desp-diff-desc">{config.rightCard.description}</p>
                <div className="desp-benefits-box">
                  <span className="desp-benefits-pill">{config.rightCard.pill}</span>
                  <ul>
                    {config.rightCard.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>
          </section>

          <section className="desp-freq-section">
            <div className="vac-reveal">
              <h2>{config.speciesHeading}</h2>
            </div>
            <div className="desp-freq-list">
              <div
                className="desp-freq-card vac-dogs vac-reveal"
                style={{ "--reveal-delay": "0ms" } as React.CSSProperties}
              >
                <div className="desp-freq-species">
                  <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#E4592C" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#E4592C" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#E4592C" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#E4592C" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#E4592C"
                    />
                  </svg>
                  <span>Perros</span>
                </div>
                <div className="desp-freq-values">
                  {config.dogsLines.map((line) => (
                    <p key={`${line.label ?? ""}${line.text}`}>
                      {line.label && <strong>{line.label} </strong>}
                      {line.text}
                    </p>
                  ))}
                </div>
              </div>

              <div
                className="desp-freq-card vac-cats vac-reveal"
                style={{ "--reveal-delay": "110ms" } as React.CSSProperties}
              >
                <div className="desp-freq-species">
                  <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden="true">
                    <ellipse cx="9" cy="10.5" rx="3.3" ry="4.4" transform="rotate(-18 9 10.5)" fill="#2E87C8" />
                    <ellipse cx="15.5" cy="6.2" rx="3.1" ry="4.4" transform="rotate(-6 15.5 6.2)" fill="#2E87C8" />
                    <ellipse cx="22.8" cy="6.4" rx="3.1" ry="4.4" transform="rotate(8 22.8 6.4)" fill="#2E87C8" />
                    <ellipse cx="29" cy="11.2" rx="3.2" ry="4.3" transform="rotate(22 29 11.2)" fill="#2E87C8" />
                    <path
                      d="M18.6 13.8C13.6 13.8 9.6 18.2 9.6 22.8C9.6 26.2 12.6 28.2 18.6 28.2C24.6 28.2 27.6 26.2 27.6 22.8C27.6 18.2 23.6 13.8 18.6 13.8Z"
                      fill="#2E87C8"
                    />
                  </svg>
                  <span>Gatos</span>
                </div>
                <div className="desp-freq-values">
                  {config.catsLines.map((line) => (
                    <p key={`${line.label ?? ""}${line.text}`}>
                      {line.label && <strong>{line.label} </strong>}
                      {line.text}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="vac-tip-card vac-reveal" aria-label="Tip ApuraPet">
            <img src={`${A}/e8c7c.png`} alt="" />
            <strong>Tip ApuraPet</strong>
            <p>{config.tipText}</p>
          </section>
        </article>

        <aside className="vac-sidebar" aria-label="Artículos relacionados y orientación">
          <div className="vac-related-block">
            <h2 className="vac-reveal">Artículos relacionados</h2>
            <div className="vac-related-list">
              {config.related.map((item, index) => (
                <a
                  className="vac-related-card vac-reveal"
                  style={{ "--reveal-delay": `${index * 95}ms` } as React.CSSProperties}
                  href={item.href}
                  onClick={(event) => navigateTo(event, item.href)}
                  key={item.title}
                >
                  <img src={`${A}/${item.image}`} alt={item.title} />
                  <div className="vac-related-copy">
                    <h3>{item.title}</h3>
                    <p>{item.subtitle}</p>
                  </div>
                  <span className="vac-related-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div
            className="vac-consult-card vac-reveal"
            style={{ "--reveal-delay": "140ms" } as React.CSSProperties}
          >
            <svg width="46" height="40" viewBox="0 0 46 40" fill="none" aria-hidden="true">
              <path
                d="M23 30C23 30 23 14 23 7C27.5 11.5 28.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C23 30 18.5 21 23 7C18.5 11.5 17.5 21 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C15 27.5 10.5 21 11 12.5C17 14 21.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 30C31 27.5 35.5 21 35 12.5C29 14 24.5 20.5 23 30Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C14 31 8 27 6 20.5C12.5 20.5 18 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M23 31C32 31 38 27 40 20.5C33.5 20.5 28 24 23 31Z"
                stroke="#024E33"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            </svg>
            <h3>{config.consultTitle}</h3>
            <p>{config.consultSubtitle}</p>
            <button
              type="button"
              className="vac-consult-btn"
              onClick={() => {
                setConsultOpen(true);
              }}
            >
              Consultar ahora <span aria-hidden="true">→</span>
            </button>
          </div>
        </aside>
      </main>

      <div className="blogs-footer-wave" aria-hidden="true">
        <svg viewBox="0 0 1920 110" preserveAspectRatio="none">
          <path
            d="M0,44 C310,-6 690,82 1080,36 C1420,-4 1710,36 1920,58 L1920,110 L0,110 Z"
            fill="#E4592C"
          />
          <path
            d="M0,56 C330,10 700,88 1090,46 C1430,8 1720,44 1920,66 L1920,110 L0,110 Z"
            fill="#FEAC1D"
          />
          <path
            d="M0,68 C350,24 720,92 1100,56 C1440,22 1730,52 1920,76 L1920,110 L0,110 Z"
            fill="#0B5C44"
          />
        </svg>
      </div>

      <Footer showNewsletter={false} />

      <OrientationConsultModal
        open={consultOpen}
        onClose={() => setConsultOpen(false)}
        titleId="blog-consult-title"
        title={config.consultTitle}
        reason={config.title}
        source={`blog-${config.slug.split("/").pop() || "detalle"}`}
        promptLabel={config.consultPromptLabel}
        placeholder={config.consultPlaceholder}
        successMessage={config.consultSuccess}
      />
    </div>
  );
}

function AppContent({
  cartItems,
  setCartItems,
  delivery,
  setDelivery,
  confirmedOrder,
  setConfirmedOrder,
  orderEmailStatus,
  setOrderEmailStatus,
  favoriteIds,
  setFavoriteIds,
}: {
  cartItems: CartItem[];
  setCartItems: React.Dispatch<React.SetStateAction<CartItem[]>>;
  delivery: DeliveryFormData;
  setDelivery: React.Dispatch<React.SetStateAction<DeliveryFormData>>;
  confirmedOrder: ConfirmedOrder | null;
  setConfirmedOrder: React.Dispatch<React.SetStateAction<ConfirmedOrder | null>>;
  orderEmailStatus: CheckoutOrderEmailStatus | null;
  setOrderEmailStatus: React.Dispatch<React.SetStateAction<CheckoutOrderEmailStatus | null>>;
  favoriteIds: string[];
  setFavoriteIds: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const [route, setRoute] = useState(window.location.pathname);
  const [locationSearch, setLocationSearch] = useState(window.location.search);
  const [headerSearchQuery, setHeaderSearchQuery] = useState(() =>
    new URLSearchParams(window.location.search).get("q") ?? "",
  );
  const [favoritesOpen, setFavoritesOpen] = useState(false);

  const {
    user,
    authReady,
    dataLoaded,
    account,
    addresses,
    paymentMethods,
    firstName,
    pendingVerificationEmail,
    syncFavoritesToAccount,
    syncCartToAccount,
  } = useAccount();

  const hydratedUserUidRef = useRef<string | null>(null);

  useEffect(() => {
    saveStoredDelivery(delivery);
  }, [delivery]);

  // Hydrate cart and favorites once when an account becomes active (on login or reload)
  useEffect(() => {
    if (!user) {
      hydratedUserUidRef.current = null;
      return;
    }
    if (!dataLoaded || !account || account.uid !== user.uid) return;

    if (hydratedUserUidRef.current !== user.uid) {
      hydratedUserUidRef.current = user.uid;

      const nextCart: CartItem[] = [];
      for (const entry of account.cartItems ?? []) {
        const product = products.find((p) => p.id === entry.id);
        if (product && entry.quantity >= 1) {
          nextCart.push({ product, quantity: Math.min(99, Math.floor(entry.quantity)) });
        }
      }
      setCartItems(nextCart);
      setFavoriteIds(account.favoriteIds);
      return;
    }

    const remoteFavKey = account.favoriteIds.join(",");
    const localFavKey = favoriteIds.join(",");
    if (remoteFavKey !== localFavKey) {
      setFavoriteIds(account.favoriteIds);
    }
  }, [user, dataLoaded, account, favoriteIds, setCartItems, setFavoriteIds]);

  // Persist cart either to the active account or to guest localStorage
  useEffect(() => {
    if (!authReady) return;
    if (user) {
      if (hydratedUserUidRef.current === user.uid) {
        void syncCartToAccount(
          cartItems.map((item) => ({ id: item.product.id, quantity: item.quantity })),
        );
      }
      return;
    }
    saveStoredCart(cartItems);
  }, [authReady, user, cartItems, syncCartToAccount]);

  // Persist favorites to guest localStorage when signed out
  useEffect(() => {
    if (!authReady || user) return;
    saveStoredGuestFavorites(favoriteIds);
  }, [authReady, user, favoriteIds]);

  useEffect(() => {
    const handleRoute = () => {
      const nextPath = window.location.pathname;
      const nextSearch = window.location.search;
      setRoute(nextPath);
      setLocationSearch(nextSearch);
      if (nextPath.startsWith("/productos")) {
        const q = new URLSearchParams(nextSearch).get("q");
        if (q !== null) {
          setHeaderSearchQuery(q);
        }
      }
      if (!window.location.hash) {
        scrollPageTop();
        window.requestAnimationFrame(scrollPageTop);
      }
    };
    window.addEventListener("popstate", handleRoute);
    return () => window.removeEventListener("popstate", handleRoute);
  }, []);

  usePageReveals(route);

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const favoriteProducts = products.filter((product) => favoriteIds.includes(product.id));

  const addToCart = (product: Product, quantity = 1) => {
    const safeQuantity = Math.max(1, Math.floor(quantity));
    setCartItems((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (!existing) return [...current, { product, quantity: safeQuantity }];
      return current.map((item) =>
        item.product.id === product.id
          ? { ...item, quantity: item.quantity + safeQuantity }
          : item,
      );
    });
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    setCartItems((current) =>
      current
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeFromCart = (productId: string) => {
    setCartItems((current) => current.filter((item) => item.product.id !== productId));
  };

  const handleConfirmOrder = async (
    order: ConfirmedOrder,
  ): Promise<CheckoutOrderConfirmResult> => {
    const serverRes = await submitDemoOrder(order);
    if (!serverRes.saved) {
      return {
        saved: false,
        emailSent: false,
        errorMessage:
          serverRes.message ||
          "No pudimos registrar tu pedido de prueba en este momento. Intenta nuevamente.",
      };
    }

    setConfirmedOrder(order);
    setOrderEmailStatus({
      orderNumber: order.orderNumber,
      emailSent: serverRes.emailSent,
      warning: serverRes.warning,
    });
    setCartItems([]);
    if (user) {
      void recordDemoOrder(user.uid, order).catch((err) => {
        console.error("Error saving demo order:", err);
      });
    }
    return {
      saved: true,
      emailSent: serverRes.emailSent,
      warning: serverRes.warning,
    };
  };

  const handleRetryOrderEmail = async (orderNumber: string) => {
    const res = await retryDemoOrderEmail(orderNumber);
    setOrderEmailStatus({
      orderNumber,
      emailSent: res.emailSent,
      warning: res.emailSent
        ? undefined
        : res.warning ||
          "Tu pedido de prueba quedó registrado, pero no pudimos enviarte el correo de confirmación.",
    });
  };

  const toggleFavorite = (product: Product) => {
    const next = favoriteIds.includes(product.id)
      ? favoriteIds.filter((id) => id !== product.id)
      : [...favoriteIds, product.id];
    setFavoriteIds(next);
    if (user) {
      void syncFavoritesToAccount(next);
    } else {
      saveStoredGuestFavorites(next);
    }
  };

  const openCartPage = () => {
    setFavoritesOpen(false);
    navigateToPath("/carrito");
  };

  const openFavoritesDrawer = () => {
    setFavoritesOpen(true);
  };

  const openAccountPage = () => {
    setFavoritesOpen(false);
    navigateToPath(user && !pendingVerificationEmail ? "/mi-cuenta" : "/mi-perfil");
  };

  const checkoutStep: CheckoutStep | null =
    route === "/carrito" || route === "/carrito/"
      ? "carrito"
      : route.startsWith("/carrito/entrega")
        ? "entrega"
        : route.startsWith("/carrito/pago")
          ? "pago"
          : route.startsWith("/carrito/confirmacion")
            ? "confirmacion"
            : null;

  const cuentaMatch = route.match(/^\/mi-cuenta(?:\/([^/?#]+))?\/?$/i);
  const rawCuentaSlug = (cuentaMatch?.[1] || "").toLowerCase();
  const cuentaSectionMap: Record<string, CuentaSection> = {
    "": "dashboard",
    pedidos: "pedidos",
    mascotas: "mascotas",
    favoritos: "favoritos",
    direcciones: "direcciones",
    "metodos-de-pago": "metodos-de-pago",
    "volver-a-comprar": "volver-a-comprar",
    notificaciones: "notificaciones",
    configuracion: "configuracion",
  };
  const matchedCuentaSection: CuentaSection | null = cuentaMatch
    ? (cuentaSectionMap[rawCuentaSlug] ?? "dashboard")
    : null;
  const isMiPerfilRoute = /^\/mi-perfil\/?$/i.test(route);

  const product3DMatch = route.match(/^\/productos\/([^/?#]+)\/3d\/?$/i);
  const matched3DProduct = product3DMatch
    ? products.find((item) => item.id === product3DMatch[1] && item.hasDetailSheet)
    : undefined;

  const productCategoryMatch = route.match(/^\/productos\/categoria\/([^/?#]+)\/?$/i);
  const searchParams = new URLSearchParams(locationSearch);
  const queryCategoryParam = searchParams.get("categoria");
  const matchedCatalogSpecies = resolveCatalogSpeciesFromParam(searchParams.get("mascota"));
  const querySearchParam = searchParams.get("q") ?? "";
  const queryBrandParam = searchParams.get("marca") ?? "";
  const rawCategorySlug = (productCategoryMatch?.[1] ?? queryCategoryParam ?? "").toLowerCase();
  const matchedCatalogCategory =
    CATALOG_CATEGORIES.find((cat) => cat.slug === rawCategorySlug)?.slug ?? null;

  const productMatch = route.match(/^\/productos\/([^/?#]+)\/?$/);
  const matchedProduct = productMatch
    ? products.find((item) => item.id === productMatch[1] && item.hasDetailSheet)
    : undefined;

  const videoTutorialMatch = route.match(/^\/aprende\/videotutoriales\/([^/?#]+)\/?$/i);
  const matchedVideoProduct = videoTutorialMatch
    ? products.find(
        (item) => item.id === videoTutorialMatch[1] && Boolean(productTutorialsById[item.id]),
      )
    : undefined;

  const extraArticle = extraBlogArticles.find((item) => route.startsWith(item.slug));

  const page = checkoutStep ? (
    <CheckoutPages
      step={checkoutStep}
      assetBase={A}
      cartItems={cartItems}
      cartCount={totalCartCount}
      favoriteCount={favoriteIds.length}
      delivery={delivery}
      confirmedOrder={confirmedOrder}
      orderEmailStatus={orderEmailStatus}
      savedAddresses={user ? addresses : []}
      savedPaymentMethods={user ? paymentMethods : []}
      onCartOpen={openCartPage}
      onFavoritesOpen={openFavoritesDrawer}
      onUpdateQuantity={updateCartQuantity}
      onRemoveItem={removeFromCart}
      onDeliveryChange={setDelivery}
      onConfirmOrder={handleConfirmOrder}
      onRetryOrderEmail={handleRetryOrderEmail}
      navigateTo={navigateTo}
      navigateToPath={navigateToPath}
      HeaderComponent={Header}
      FooterComponent={Footer}
    />
  ) : matchedCuentaSection ? (
    !authReady ? (
      <div className="page acc-page">
        <Header
          cartCount={totalCartCount}
          favoriteCount={favoriteIds.length}
          onCartOpen={openCartPage}
          onFavoritesOpen={openFavoritesDrawer}
        />
        <main className="acc-auth-loading" role="status">
          <div className="acc-auth-loading-box">
            <strong>Verificando tu sesión...</strong>
            <p>Un momento mientras cargamos tu cuenta de ApuraPet.</p>
          </div>
        </main>
        <Footer showNewsletter={false} />
      </div>
    ) : !user ? (
      <MiPerfilPage
        assetBase={A}
        cartCount={totalCartCount}
        favoriteCount={favoriteIds.length}
        authGuardMessage="Inicia sesión o crea tu cuenta para entrar a Mi cuenta."
        onCartOpen={openCartPage}
        onFavoritesOpen={openFavoritesDrawer}
        navigateTo={navigateTo}
        navigateToPath={navigateToPath}
        HeaderComponent={Header}
        FooterComponent={Footer}
      />
    ) : (
      <MiCuentaPage
        section={matchedCuentaSection}
        assetBase={A}
        cartCount={totalCartCount}
        favoriteIds={favoriteIds}
        onCartOpen={openCartPage}
        onFavoritesOpen={openFavoritesDrawer}
        onAddToCart={addToCart}
        onToggleFavorite={toggleFavorite}
        navigateTo={navigateTo}
        navigateToPath={navigateToPath}
        HeaderComponent={Header}
        FooterComponent={Footer}
      />
    )
  ) : isMiPerfilRoute ? (
    <MiPerfilPage
      assetBase={A}
      cartCount={totalCartCount}
      favoriteCount={favoriteIds.length}
      onCartOpen={openCartPage}
      onFavoritesOpen={openFavoritesDrawer}
      navigateTo={navigateTo}
      navigateToPath={navigateToPath}
      HeaderComponent={Header}
      FooterComponent={Footer}
    />
  ) : route.startsWith("/aprende/blogs/calendario-de-vacunacion") ? (
    <VacunacionBlogPage cartCount={totalCartCount} onCartOpen={openCartPage} />
  ) : route.startsWith("/aprende/blogs/desparasitacion-interna-y-externa") ? (
    <DesparasitacionBlogPage cartCount={totalCartCount} onCartOpen={openCartPage} />
  ) : route.startsWith("/aprende/blogs/esterilizacion-o-castracion") ? (
    <EsterilizacionBlogPage cartCount={totalCartCount} onCartOpen={openCartPage} />
  ) : route.startsWith("/aprende/blogs/chequeos-generales") ? (
    <ChequeosBlogPage cartCount={totalCartCount} onCartOpen={openCartPage} />
  ) : extraArticle ? (
    <BlogDetailPage
      key={extraArticle.slug}
      config={extraArticle}
      cartCount={totalCartCount}
      onCartOpen={openCartPage}
    />
  ) : matchedVideoProduct ? (
    <VideotutorialPlayerPage
      key={matchedVideoProduct.id}
      product={matchedVideoProduct}
      assetBase={A}
      cartCount={totalCartCount}
      favoriteCount={favoriteIds.length}
      onCartOpen={openCartPage}
      onFavoritesOpen={openFavoritesDrawer}
      navigateTo={navigateTo}
      HeaderComponent={Header}
      FooterComponent={Footer}
    />
  ) : route.startsWith("/aprende/videotutoriales") || route.startsWith("/videotutoriales") ? (
    <VideotutorialesPage
      assetBase={A}
      cartCount={totalCartCount}
      favoriteCount={favoriteIds.length}
      onCartOpen={openCartPage}
      onFavoritesOpen={openFavoritesDrawer}
      navigateTo={navigateTo}
      HeaderComponent={Header}
      FooterComponent={Footer}
    />
  ) : route.startsWith("/aprende/blogs") || route.startsWith("/blogs") ? (
    <BlogsPage cartCount={totalCartCount} onCartOpen={openCartPage} />
  ) : route.startsWith("/encuentra-el-ideal") ? (
    <IdealPage
      cartCount={totalCartCount}
      favoriteIds={favoriteIds}
      onCartOpen={openCartPage}
      onAddToCart={addToCart}
      onToggleFavorite={toggleFavorite}
    />
  ) : route.startsWith("/ayuda") ? (
    <AyudaPage
      assetBase={A}
      cartCount={totalCartCount}
      onCartOpen={openCartPage}
      products={products}
      navigateTo={navigateTo}
      scrollPageTop={scrollPageTop}
      HeaderComponent={Header}
      FooterComponent={Footer}
    />
  ) : route.startsWith("/nosotros") ? (
    <NosotrosPage
      assetBase={A}
      cartCount={totalCartCount}
      onCartOpen={openCartPage}
      products={products}
      navigateTo={navigateTo}
      scrollPageTop={scrollPageTop}
      HeaderComponent={Header}
      FooterComponent={Footer}
    />
  ) : matched3DProduct ? (
    <Product3DViewerPage
      key={matched3DProduct.id}
      product={matched3DProduct}
      assetBase={A}
      cartCount={totalCartCount}
      favoriteCount={favoriteIds.length}
      onCartOpen={openCartPage}
      onFavoritesOpen={openFavoritesDrawer}
      navigateTo={navigateTo}
      HeaderComponent={Header}
      FooterComponent={Footer}
    />
  ) : matchedProduct ? (
    <ProductDetailPage
      key={matchedProduct.id}
      product={matchedProduct}
      assetBase={A}
      cartCount={totalCartCount}
      favoriteCount={favoriteIds.length}
      isFavorite={favoriteIds.includes(matchedProduct.id)}
      onCartOpen={openCartPage}
      onFavoritesOpen={openFavoritesDrawer}
      onAddToCart={addToCart}
      onToggleFavorite={toggleFavorite}
      onOpen3D={(item) => navigateToPath(`/productos/${item.id}/3d`)}
      onOpenTutorial={(item) => navigateToPath(`/aprende/videotutoriales/${item.id}`)}
      navigateTo={navigateTo}
      HeaderComponent={Header}
      FooterComponent={Footer}
    />
  ) : route.startsWith("/productos") ? (
    <ProductsPage
      activeCategorySlug={matchedCatalogCategory}
      activeSpeciesSlug={matchedCatalogSpecies}
      activeSearchQuery={querySearchParam}
      activeBrandParam={queryBrandParam}
      onClearAll={() => {
        setHeaderSearchQuery("");
        navigateToPath("/productos#catalogo");
      }}
      cartCount={totalCartCount}
      favoriteIds={favoriteIds}
      onCartOpen={openCartPage}
      onAddToCart={addToCart}
      onToggleFavorite={toggleFavorite}
    />
  ) : (
    <HomePage
      cartCount={totalCartCount}
      favoriteIds={favoriteIds}
      onCartOpen={openCartPage}
      onAddToCart={addToCart}
      onToggleFavorite={toggleFavorite}
    />
  );

  return (
    <ShopHeaderContext.Provider
      value={{
        favoriteCount: favoriteIds.length,
        onFavoritesOpen: openFavoritesDrawer,
        isSignedIn: Boolean(user),
        accountName: firstName,
        onAccountOpen: openAccountPage,
        searchQuery: headerSearchQuery,
        setSearchQuery: setHeaderSearchQuery,
      }}
    >
      {page}
      <FavoritesDrawer
        favorites={favoriteProducts}
        open={favoritesOpen}
        onClose={() => setFavoritesOpen(false)}
        onAddToCart={(product) => addToCart(product, 1)}
        onRemoveFavorite={toggleFavorite}
        onOpenProduct={(product) => navigateToPath(`/productos/${product.id}`)}
      />
    </ShopHeaderContext.Provider>
  );
}

export default function App() {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => loadStoredCart());
  const [delivery, setDelivery] = useState<DeliveryFormData>(() => loadStoredDelivery());
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);
  const [orderEmailStatus, setOrderEmailStatus] = useState<CheckoutOrderEmailStatus | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadStoredGuestFavorites());

  const handleSignedOutReset = useCallback(() => {
    setCartItems([]);
    setFavoriteIds([]);
    setDelivery(EMPTY_DELIVERY_FORM);
    setConfirmedOrder(null);
    setOrderEmailStatus(null);
  }, []);

  return (
    <AccountErrorBoundary>
      <AccountProvider onSignedOutReset={handleSignedOutReset}>
        <AppContent
          cartItems={cartItems}
          setCartItems={setCartItems}
          delivery={delivery}
          setDelivery={setDelivery}
          confirmedOrder={confirmedOrder}
          setConfirmedOrder={setConfirmedOrder}
          orderEmailStatus={orderEmailStatus}
          setOrderEmailStatus={setOrderEmailStatus}
          favoriteIds={favoriteIds}
          setFavoriteIds={setFavoriteIds}
        />
      </AccountProvider>
    </AccountErrorBoundary>
  );
}
