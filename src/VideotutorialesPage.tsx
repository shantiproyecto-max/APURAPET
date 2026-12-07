import { useEffect, useMemo, useState } from "react";
import type { ComponentType, MouseEvent } from "react";
import {
  catalogProducts,
  getProductVideoPosterUrl,
  productTutorialsById,
  type TutorialBrand,
  type TutorialPet,
  type TutorialTopic,
} from "./productSheetsData";

type VideotutorialesPageProps = {
  assetBase: string;
  cartCount: number;
  favoriteCount?: number;
  onCartOpen: () => void;
  onFavoritesOpen?: () => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  HeaderComponent: ComponentType<{
    cartCount?: number;
    favoriteCount?: number;
    onCartOpen?: () => void;
    onFavoritesOpen?: () => void;
  }>;
  FooterComponent: ComponentType<{ showNewsletter?: boolean }>;
};

const TOPIC_OPTIONS: { id: TutorialTopic; label: string }[] = [
  { id: "Limpieza", label: "Limpieza" },
  { id: "Cuidado de piel", label: "Cuidado de piel" },
  { id: "Cuidado de oídos", label: "Cuidado de oídos" },
  { id: "Salud y bienestar", label: "Salud y bienestar" },
];

const PET_OPTIONS: TutorialPet[] = ["Perro", "Gato"];

const BRAND_OPTIONS: TutorialBrand[] = [
  "LabEca",
  "Inaba",
  "Petmedica",
  "Vetoquinol",
  "Applaws",
];

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function TopicIcon({ topic }: { topic: TutorialTopic | "all" }) {
  if (topic === "all") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
        <path d="m10.5 9.2 4.5 2.8-4.5 2.8V9.2Z" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (topic === "Limpieza") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M9 4h5v2.5H9zM8 9.5h7a2 2 0 0 1 2 2v7.2a1.3 1.3 0 0 1-1.3 1.3H7.3A1.3 1.3 0 0 1 6 18.7v-7.2a2 2 0 0 1 2-2Z" />
        <path d="M11.5 6.5v3" />
      </svg>
    );
  }
  if (topic === "Cuidado de piel") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="9" cy="6.2" r="1.4" />
        <circle cx="13.5" cy="5.5" r="1.4" />
        <circle cx="17.2" cy="7.5" r="1.3" />
        <path d="M5 15.2c1.5-1.2 3.4-1.3 5.2-.3l2.1 1.1h4.2a1.7 1.7 0 0 1 0 3.4H9.4L5 18.2v-3Z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (topic === "Cuidado de oídos") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M8.5 9.2a4.8 4.8 0 0 1 9.5 1c0 2.5-1.6 3.7-2.6 5.2-.6.9-1 2.2-2.4 2.6a2.3 2.3 0 0 1-2.8-2.2" strokeLinecap="round" />
        <path d="M11.2 10.2a2 2 0 0 1 3.8.7c0 1.2-1 1.8-1.6 2.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 20s-7-4.5-7-9.6A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 2.9C19 15.5 12 20 12 20Z" strokeLinejoin="round" />
      <path d="M12 10.5v4M10 12.5h4" strokeLinecap="round" />
    </svg>
  );
}

function PlayMiniIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="m7.2 5.4 7.6 4.6-7.6 4.6V5.4Z" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`vid-chevron${open ? " is-open" : ""}`}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="m5.5 7.8 4.5 4.5 4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function VideotutorialesPage({
  assetBase,
  cartCount,
  favoriteCount = 0,
  onCartOpen,
  onFavoritesOpen,
  navigateTo,
  HeaderComponent,
  FooterComponent,
}: VideotutorialesPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTopics, setSelectedTopics] = useState<TutorialTopic[]>([]);
  const [selectedPets, setSelectedPets] = useState<TutorialPet[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<TutorialBrand[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openSections, setOpenSections] = useState({
    temas: true,
    mascota: true,
    marca: true,
  });

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  const allTutorials = useMemo(() => {
    return catalogProducts
      .filter((product) => Boolean(productTutorialsById[product.id]))
      .map((product) => ({
        product,
        tutorial: productTutorialsById[product.id],
      }));
  }, []);

  const filteredTutorials = useMemo(() => {
    const query = normalizeText(searchQuery);
    return allTutorials.filter(({ product, tutorial }) => {
      if (query) {
        const haystack = normalizeText(`${product.name} ${product.presentation} ${tutorial.brand}`);
        if (!haystack.includes(query)) return false;
      }
      if (selectedTopics.length > 0) {
        const matchesTopic = selectedTopics.some((topic) => tutorial.topics.includes(topic));
        if (!matchesTopic) return false;
      }
      if (selectedPets.length > 0) {
        const matchesPet = selectedPets.some((pet) => tutorial.pets.includes(pet));
        if (!matchesPet) return false;
      }
      if (selectedBrands.length > 0 && !selectedBrands.includes(tutorial.brand)) {
        return false;
      }
      return true;
    });
  }, [allTutorials, searchQuery, selectedTopics, selectedPets, selectedBrands]);

  const activeFilterCount =
    selectedTopics.length + selectedPets.length + selectedBrands.length;

  const hasActiveFilters = searchQuery.trim().length > 0 || activeFilterCount > 0;

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedTopics([]);
    setSelectedPets([]);
    setSelectedBrands([]);
  };

  const toggleTopic = (topic: TutorialTopic) => {
    setSelectedTopics((current) =>
      current.includes(topic) ? current.filter((item) => item !== topic) : [...current, topic],
    );
  };

  const togglePet = (pet: TutorialPet) => {
    setSelectedPets((current) =>
      current.includes(pet) ? current.filter((item) => item !== pet) : [...current, pet],
    );
  };

  const toggleBrand = (brand: TutorialBrand) => {
    setSelectedBrands((current) =>
      current.includes(brand) ? current.filter((item) => item !== brand) : [...current, brand],
    );
  };

  const scrollToGrid = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    document.getElementById("tutoriales")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="page vid-page">
      <HeaderComponent
        cartCount={cartCount}
        favoriteCount={favoriteCount}
        onCartOpen={onCartOpen}
        onFavoritesOpen={onFavoritesOpen}
      />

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
            Videotutoriales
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
            <p>Encuentra el tutorial de tu producto.</p>
            <a className="blogs-hero-cta" href="#tutoriales" onClick={scrollToGrid}>
              Explorar tutoriales <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
        <div className="blogs-hero-art">
          <img
            src={`${assetBase}/blog-hero-pets.png`}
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

      <main className="vid-main" id="tutoriales">
        <div className="vid-mobile-toolbar">
          <button
            type="button"
            className="vid-mobile-filter-toggle"
            aria-expanded={mobileFiltersOpen}
            aria-controls="vid-filters-panel"
            onClick={() => setMobileFiltersOpen((open) => !open)}
          >
            <span>Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            <span aria-hidden="true">{mobileFiltersOpen ? "▲" : "▼"}</span>
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              className="vid-mobile-clear-btn"
              onClick={clearAllFilters}
            >
              Limpiar filtros
            </button>
          )}
        </div>

        <div className="vid-layout">
          <aside
            id="vid-filters-panel"
            className={`vid-sidebar${mobileFiltersOpen ? " is-mobile-open" : ""}`}
            aria-label="Filtros de videotutoriales"
          >
            <div className="vid-filter-top">
              <strong>
                Filtros
                {activeFilterCount > 0 && (
                  <span className="vid-filter-count-pill">{activeFilterCount}</span>
                )}
              </strong>
              <button
                type="button"
                className="vid-clear-btn"
                onClick={clearAllFilters}
                disabled={!hasActiveFilters}
              >
                Limpiar filtros
              </button>
            </div>

            <div className="vid-filter-card">
              <button
                type="button"
                className="vid-filter-heading"
                aria-expanded={openSections.temas}
                onClick={() =>
                  setOpenSections((prev) => ({ ...prev, temas: !prev.temas }))
                }
              >
                <span>Tema</span>
                <ChevronIcon open={openSections.temas} />
              </button>

              {openSections.temas && (
                <div className="vid-filter-options">
                  <button
                    type="button"
                    className={`vid-all-topics-btn${selectedTopics.length === 0 ? " is-active" : ""}`}
                    onClick={() => setSelectedTopics([])}
                  >
                    <TopicIcon topic="all" />
                    <span>Todos los temas</span>
                  </button>

                  {TOPIC_OPTIONS.map((topic) => {
                    const checked = selectedTopics.includes(topic.id);
                    return (
                      <label className="vid-check-row" key={topic.id}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTopic(topic.id)}
                        />
                        <span className="vid-check-icon">
                          <TopicIcon topic={topic.id} />
                        </span>
                        <span className="vid-check-label">{topic.label}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="vid-filter-card">
              <button
                type="button"
                className="vid-filter-heading"
                aria-expanded={openSections.mascota}
                onClick={() =>
                  setOpenSections((prev) => ({ ...prev, mascota: !prev.mascota }))
                }
              >
                <span>Mascota</span>
                <ChevronIcon open={openSections.mascota} />
              </button>

              {openSections.mascota && (
                <div className="vid-filter-options">
                  {PET_OPTIONS.map((pet) => (
                    <label className="vid-check-row" key={pet}>
                      <input
                        type="checkbox"
                        checked={selectedPets.includes(pet)}
                        onChange={() => togglePet(pet)}
                      />
                      <span className="vid-check-label">{pet}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="vid-filter-card">
              <button
                type="button"
                className="vid-filter-heading"
                aria-expanded={openSections.marca}
                onClick={() =>
                  setOpenSections((prev) => ({ ...prev, marca: !prev.marca }))
                }
              >
                <span>Marca</span>
                <ChevronIcon open={openSections.marca} />
              </button>

              {openSections.marca && (
                <div className="vid-filter-options">
                  {BRAND_OPTIONS.map((brand) => (
                    <label className="vid-check-row" key={brand}>
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(brand)}
                        onChange={() => toggleBrand(brand)}
                      />
                      <span className="vid-check-label">{brand}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div className="vid-filters-footer">
              <button
                type="button"
                className="vid-filter-clear-footer"
                onClick={clearAllFilters}
                disabled={!hasActiveFilters}
              >
                Limpiar filtros
              </button>
              <button
                type="button"
                className="vid-filter-apply-btn"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Aplicar{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </button>
            </div>
          </aside>

          <section className="vid-catalog-col" aria-labelledby="vid-catalog-heading">
            <div className="vid-catalog-header">
              <div>
                <h2 id="vid-catalog-heading" className="vid-catalog-title">
                  <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
                    <rect
                      x="18"
                      y="3"
                      width="6"
                      height="14"
                      rx="3"
                      transform="rotate(-14 18 3)"
                      fill="#F6B318"
                    />
                    <rect
                      x="7"
                      y="10"
                      width="6"
                      height="14"
                      rx="3"
                      transform="rotate(-44 7 10)"
                      fill="#F6B318"
                    />
                    <rect
                      x="2"
                      y="22"
                      width="5"
                      height="12"
                      rx="2.5"
                      transform="rotate(-74 2 22)"
                      fill="#F6B318"
                    />
                  </svg>
                  <span>Videotutoriales</span>
                </h2>
                <p className="vid-count">
                  {filteredTutorials.length}{" "}
                  {filteredTutorials.length === 1 ? "tutorial" : "tutoriales"}
                </p>
              </div>

              <label className="vid-search-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                </svg>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  aria-label="Buscar por nombre del producto"
                  placeholder="Buscar por nombre del producto"
                />
              </label>
            </div>

            {filteredTutorials.length === 0 ? (
              <div className="vid-empty-state">
                <strong>No encontramos tutoriales con esos filtros</strong>
                <p>Prueba quitando algún filtro o buscando otro nombre de producto.</p>
                <button type="button" className="vid-empty-reset" onClick={clearAllFilters}>
                  Limpiar filtros
                </button>
              </div>
            ) : (
              <div className="vid-grid">
                {filteredTutorials.map(({ product, tutorial }) => {
                  const playerPath = `/aprende/videotutoriales/${product.id}`;
                  const posterUrl = getProductVideoPosterUrl(tutorial.mp4Filename);
                  return (
                    <article className="vid-card" key={product.id}>
                      <a
                        className="vid-card-thumb"
                        href={playerPath}
                        onClick={(event) => navigateTo(event, playerPath)}
                        aria-label={`Abrir videotutorial de ${product.name}`}
                      >
                        <img
                          src={posterUrl}
                          alt={`Fotograma de ${product.name}`}
                          loading="lazy"
                        />
                        {tutorial.isReferentialTutorial && (
                          <span className="vid-card-ref-badge">Tutorial referencial</span>
                        )}
                      </a>

                      <div className="vid-card-body">
                        <h3>
                          <a
                            href={playerPath}
                            onClick={(event) => navigateTo(event, playerPath)}
                          >
                            {product.name}
                          </a>
                        </h3>

                        <a
                          className="vid-card-btn"
                          href={playerPath}
                          onClick={(event) => navigateTo(event, playerPath)}
                        >
                          <PlayMiniIcon />
                          <span>Ver tutorial</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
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

      <FooterComponent showNewsletter={false} />
    </div>
  );
}
