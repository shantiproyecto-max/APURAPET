import { useEffect, useRef, useState } from "react";
import type { ComponentType, MouseEvent } from "react";
import {
  getProductVideoPosterUrl,
  getProductVideoUrl,
  productSheetsById,
  productTutorialsById,
  type CatalogProduct,
} from "./productSheetsData";

type VideotutorialPlayerPageProps = {
  product: CatalogProduct;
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

function VideoBadgeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m10 9 5.5 3-5.5 3V9Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function VideotutorialPlayerPage({
  product,
  assetBase,
  cartCount,
  favoriteCount = 0,
  onCartOpen,
  onFavoritesOpen,
  navigateTo,
  HeaderComponent,
  FooterComponent,
}: VideotutorialPlayerPageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  const tutorial = productTutorialsById[product.id];
  const sheet = productSheetsById[product.id];
  const detailPath = `/productos/${product.id}`;
  const catalogPath = "/aprende/videotutoriales";

  useEffect(() => {
    setVideoFailed(false);
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = 0;
  }, [product.id]);

  const videoUrl = tutorial ? getProductVideoUrl(tutorial.mp4Filename) : "";
  const posterUrl = tutorial ? getProductVideoPosterUrl(tutorial.mp4Filename) : "";

  return (
    <div className="page pdp3d-page vid-player-page">
      <HeaderComponent
        cartCount={cartCount}
        favoriteCount={favoriteCount}
        onCartOpen={onCartOpen}
        onFavoritesOpen={onFavoritesOpen}
      />

      <main className="pdp3d-main">
        <div className="pdp3d-container">
          <div className="vid-player-top-nav">
            <div className="vid-player-nav-group">
              <a
                className="pdp3d-back-link"
                href="/"
                onClick={(event) => navigateTo(event, "/")}
              >
                <span aria-hidden="true">←</span>
                <span>Volver a Inicio</span>
              </a>
              <a
                className="pdp3d-back-link"
                href={catalogPath}
                onClick={(event) => navigateTo(event, catalogPath)}
              >
                <span aria-hidden="true">←</span>
                <span>Volver a Videotutoriales</span>
              </a>
            </div>
            <a
              className="pdp3d-back-link"
              href={detailPath}
              onClick={(event) => navigateTo(event, detailPath)}
            >
              <span>Volver a la ficha del producto</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <section className="pdp3d-card" aria-labelledby="vid-player-heading">
            <header className="pdp3d-card-header">
              <div className="pdp3d-eyebrow">
                <VideoBadgeIcon />
                <span>VIDEOTUTORIAL</span>
              </div>
              <h1 id="vid-player-heading">{product.name} · Videotutorial</h1>
              <p className="pdp3d-subtitle">
                {sheet?.shortDescription ??
                  "Aprende paso a paso cómo utilizar este producto de manera segura."}
              </p>
            </header>

            <div className="vid-player-stage">
              <span className="pdp3d-badge-360">VIDEO PASO A PASO</span>
              {tutorial?.isReferentialTutorial && (
                <span className="pdp3d-badge-ref" title={tutorial.referentialNote}>
                  Tutorial referencial
                </span>
              )}

              {!tutorial || videoFailed ? (
                <div className="pdp3d-fallback" role="status">
                  <div className="pdp3d-fallback-photo">
                    <img
                      src={`${assetBase}/${product.image}`}
                      alt={`${product.name} (${product.presentation})`}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="pdp3d-fallback-notice">
                    <strong>No pudimos reproducir este videotutorial ahora</strong>
                    <p>
                      El archivo de video ({tutorial?.mp4Filename ?? "sin archivo"}) no pudo
                      cargarse en este navegador.
                    </p>
                    <a
                      className="pdp3d-fallback-btn"
                      href={catalogPath}
                      onClick={(event) => navigateTo(event, catalogPath)}
                    >
                      Volver a Videotutoriales
                    </a>
                  </div>
                </div>
              ) : (
                <div className="vid-video-frame">
                  <video
                    ref={videoRef}
                    key={videoUrl}
                    className="vid-video-el"
                    src={videoUrl}
                    poster={posterUrl}
                    controls
                    playsInline
                    preload="metadata"
                    aria-label={`Videotutorial de ${product.name}`}
                    onError={() => setVideoFailed(true)}
                  />
                </div>
              )}
            </div>

            <footer className="pdp3d-card-footer">
              <div className="pdp3d-footer-row">
                <div className="pdp3d-product-meta">
                  <span className="pdp3d-meta-icon" aria-hidden="true">
                    <VideoBadgeIcon />
                  </span>
                  <div className="pdp3d-meta-text">
                    <strong>
                      {product.name} · {product.presentation}
                    </strong>
                    {tutorial?.isReferentialTutorial ? (
                      <span className="pdp3d-meta-label is-referential">
                        <b>Tutorial referencial</b>
                        {tutorial.referentialNote ? ` · ${tutorial.referentialNote}` : ""}
                      </span>
                    ) : (
                      <span className="pdp3d-meta-label">Tutorial del producto</span>
                    )}
                  </div>
                </div>

                <div className="vid-footer-actions">
                  <a
                    className="vid-secondary-cta"
                    href={catalogPath}
                    onClick={(event) => navigateTo(event, catalogPath)}
                  >
                    Volver a Videotutoriales
                  </a>
                  <a
                    className="pdp3d-return-cta"
                    href={detailPath}
                    onClick={(event) => navigateTo(event, detailPath)}
                  >
                    <span>Volver a la ficha del producto</span>
                  </a>
                </div>
              </div>

              <p className="pdp3d-helper-caption">
                El video inicia en pausa. Puedes reproducir, pausar, avanzar o retroceder con la
                barra, ajustar el volumen y abrir pantalla completa.
              </p>
            </footer>
          </section>
        </div>
      </main>

      <FooterComponent showNewsletter={false} />
    </div>
  );
}
