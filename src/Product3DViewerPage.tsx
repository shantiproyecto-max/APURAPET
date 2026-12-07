import { useCallback, useEffect, useRef, useState } from "react";
import type { ComponentType, MouseEvent } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { CatalogProduct } from "./productSheetsData";
import { getProductModelUrl, product3DModelsById } from "./productSheetsData";

type Product3DViewerPageProps = {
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

type ViewerStatus = "loading" | "ready" | "error" | "unsupported";

type ViewerApi = {
  rotateBy: (deltaRad: number) => void;
  zoomBy: (factor: number) => void;
  resetView: () => void;
};

function CubeOutlineIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M12 2.8 4.2 7.2v9.6L12 21.2l7.8-4.4V7.2L12 2.8Z" strokeLinejoin="round" />
      <path d="M4.2 7.2 12 11.6l7.8-4.4M12 11.6v9.6" strokeLinejoin="round" />
    </svg>
  );
}

function RotateLeftIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M9 14 4 9l5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RotateRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="m15 14 5-5-5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
      <path d="M5 12h14" strokeLinecap="round" />
    </svg>
  );
}

function ResetViewIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" aria-hidden="true">
      <path d="M3.8 11.5a8.2 8.2 0 1 1 2.1 5.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.5 7v4.8h4.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ReturnBoxIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.85" aria-hidden="true">
      <path d="M4 12.5v2.2a1.8 1.8 0 0 0 1.8 1.8h8.4a1.8 1.8 0 0 0 1.8-1.8v-2.2" strokeLinecap="round" />
      <path d="M10 12.5V3.8M6.6 7.1 10 3.7l3.4 3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function detectSoftwareGl(): { supported: boolean; isSoftwareGl: boolean } {
  if (typeof window === "undefined") return { supported: false, isSoftwareGl: false };
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { powerPreference: "high-performance" }) ||
      canvas.getContext("webgl", { powerPreference: "high-performance" });
    if (!gl) return { supported: false, isSoftwareGl: false };

    const debugExt = gl.getExtension("WEBGL_debug_renderer_info");
    const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || "") : "";
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

function createContactShadowDisc(): THREE.Mesh {
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const ctx = shadowCanvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
    gradient.addColorStop(0, "rgba(11, 60, 44, 0.24)");
    gradient.addColorStop(0.55, "rgba(11, 60, 44, 0.10)");
    gradient.addColorStop(1, "rgba(11, 60, 44, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(shadowCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const geometry = new THREE.PlaneGeometry(2.2, 2.2);
  const disc = new THREE.Mesh(geometry, material);
  disc.rotation.x = -Math.PI / 2;
  return disc;
}

function disposeObjectResources(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((mat) => {
        if (!mat) return;
        for (const value of Object.values(mat)) {
          if (value && typeof value === "object" && (value as THREE.Texture).isTexture) {
            (value as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      });
    }
  });
}

export default function Product3DViewerPage({
  product,
  assetBase,
  cartCount,
  favoriteCount = 0,
  onCartOpen,
  onFavoritesOpen,
  navigateTo,
  HeaderComponent,
  FooterComponent,
}: Product3DViewerPageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerApiRef = useRef<ViewerApi | null>(null);
  const [status, setStatus] = useState<ViewerStatus>("loading");
  const [errorReason, setErrorReason] = useState<string>("");

  const modelConfig = product3DModelsById[product.id];
  const detailPath = `/productos/${product.id}`;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (!modelConfig) {
      setStatus("error");
      setErrorReason("No encontramos un modelo 3D asignado para este producto.");
      return;
    }

    const { supported, isSoftwareGl } = detectSoftwareGl();
    if (!supported) {
      setStatus("unsupported");
      setErrorReason("Tu dispositivo o navegador no es compatible con la vista 3D interactiva.");
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let needsRender = false;
    const abortController = new AbortController();

    setStatus("loading");
    setErrorReason("");
    viewerApiRef.current = null;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setStatus("unsupported");
      setErrorReason("No se pudo iniciar el entorno gráfico 3D en este dispositivo.");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.outline = "none";
    renderer.domElement.setAttribute("aria-label", `Visor interactivo 3D de ${product.name}`);

    host.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const width = Math.max(host.clientWidth, 320);
    const height = Math.max(host.clientHeight, 320);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 80);
    camera.position.set(0, 0.25, 4.6);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.85;
    roomEnv.dispose();

    const hemiLight = new THREE.HemisphereLight(0xf6fbf8, 0xd8e2dc, 0.72);
    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.35);
    keyLight.position.set(3.5, 5.5, 5.0);
    const fillLight = new THREE.DirectionalLight(0xeef6ff, 0.68);
    fillLight.position.set(-4.0, 2.5, 3.2);
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.45);
    rimLight.position.set(0, 4.0, -5.0);
    scene.add(hemiLight, keyLight, fillLight, rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = false;
    controls.autoRotate = false;
    controls.rotateSpeed = 0.82;
    controls.zoomSpeed = 0.9;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI - 0.14;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };

    const initialCameraPos = new THREE.Vector3(0, 0.25, 4.6);
    const initialTarget = new THREE.Vector3(0, -0.05, 0);
    let modelGroup: THREE.Group | null = null;

    const renderNow = () => {
      rafId = 0;
      const keepGoing = controls.enableDamping ? controls.update() : false;
      renderer.render(scene, camera);
      if (keepGoing || needsRender) {
        needsRender = false;
        rafId = window.requestAnimationFrame(renderNow);
      }
    };

    const requestRender = () => {
      if (cancelled) return;
      needsRender = true;
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderNow);
      }
    };

    const handleControlsChange = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderNow);
      }
    };
    controls.addEventListener("change", handleControlsChange);

    const resizeObserver = new ResizeObserver((entries) => {
      if (cancelled) return;
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 260);
      const h = Math.max(Math.floor(entry.contentRect.height), 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    });
    resizeObserver.observe(host);

    const rotateBy = (deltaAzimuth: number) => {
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta += deltaAzimuth;
      offset.setFromSpherical(spherical);
      camera.position.copy(controls.target).add(offset);
      camera.lookAt(controls.target);
      controls.update();
      requestRender();
    };

    const zoomBy = (factor: number) => {
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.radius = THREE.MathUtils.clamp(
        spherical.radius * factor,
        controls.minDistance,
        controls.maxDistance,
      );
      offset.setFromSpherical(spherical);
      camera.position.copy(controls.target).add(offset);
      camera.lookAt(controls.target);
      controls.update();
      requestRender();
    };

    const resetView = () => {
      camera.position.copy(initialCameraPos);
      controls.target.copy(initialTarget);
      camera.lookAt(initialTarget);
      controls.update();
      requestRender();
    };

    viewerApiRef.current = { rotateBy, zoomBy, resetView };

    const dracoLoader = new DRACOLoader();
    const baseUrl = import.meta.env.BASE_URL || "/";
    const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
    dracoLoader.setDecoderPath(`${normalizedBase}draco/`);

    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    const modelUrl = getProductModelUrl(modelConfig.glbFilename);

    const loadModel = async () => {
      try {
        const response = await fetch(modelUrl, { signal: abortController.signal });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("text/html")) {
          throw new Error("Archivo .glb no encontrado en recursos públicos.");
        }

        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        // Validate binary GLB magic ("glTF") or JSON GLTF ("{") before parsing
        const headerBytes = new Uint8Array(buffer.slice(0, 4));
        const isBinaryGlb =
          headerBytes[0] === 0x67 &&
          headerBytes[1] === 0x6c &&
          headerBytes[2] === 0x54 &&
          headerBytes[3] === 0x46;
        const isJsonGltf = headerBytes[0] === 0x7b;
        if (!isBinaryGlb && !isJsonGltf) {
          throw new Error("El recurso recibido no corresponde a un archivo 3D válido.");
        }

        gltfLoader.parse(
          buffer,
          `${normalizedBase}models/`,
          (gltf) => {
            if (cancelled) {
              disposeObjectResources(gltf.scene);
              return;
            }

            const wrapper = new THREE.Group();
            const rawModel = gltf.scene;
            const maxAniso = isSoftwareGl
              ? 1
              : Math.min(8, renderer.capabilities.getMaxAnisotropy());
            if (maxAniso > 1) {
              rawModel.traverse((obj) => {
                if ((obj as THREE.Mesh).isMesh) {
                  const mats = Array.isArray((obj as THREE.Mesh).material)
                    ? ((obj as THREE.Mesh).material as THREE.Material[])
                    : [(obj as THREE.Mesh).material];
                  mats.forEach((mat) => {
                    const std = mat as THREE.MeshStandardMaterial;
                    if (std?.map) {
                      std.map.anisotropy = maxAniso;
                      std.map.needsUpdate = true;
                    }
                  });
                }
              });
            }

            const rawBox = new THREE.Box3().setFromObject(rawModel);
            const rawSize = new THREE.Vector3();
            rawBox.getSize(rawSize);
            const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
            const normalizeScale = 2.2 / maxDim;
            rawModel.scale.setScalar(normalizeScale);

            const scaledBox = new THREE.Box3().setFromObject(rawModel);
            const scaledCenter = new THREE.Vector3();
            const scaledSize = new THREE.Vector3();
            scaledBox.getCenter(scaledCenter);
            scaledBox.getSize(scaledSize);

            rawModel.position.sub(scaledCenter);
            wrapper.add(rawModel);

            const shadowDisc = createContactShadowDisc();
            const shadowScale = Math.max(scaledSize.x, scaledSize.z, 0.9) * 1.15;
            shadowDisc.scale.setScalar(shadowScale);
            shadowDisc.position.y = -scaledSize.y * 0.5 - 0.025;
            wrapper.add(shadowDisc);

            scene.add(wrapper);
            modelGroup = wrapper;

            const fovRad = THREE.MathUtils.degToRad(camera.fov);
            const aspect = Math.max(camera.aspect, 0.6);
            const distY = (scaledSize.y * 0.5) / Math.tan(fovRad * 0.5);
            const distX = (scaledSize.x * 0.5) / (Math.tan(fovRad * 0.5) * aspect);
            const fitDist = Math.max(distY, distX) * 1.44 + scaledSize.z * 0.55;

            initialTarget.set(0, -scaledSize.y * 0.06, 0);
            initialCameraPos.set(0, scaledSize.y * 0.04, fitDist);

            camera.position.copy(initialCameraPos);
            controls.target.copy(initialTarget);
            controls.minDistance = Math.max(0.9, fitDist * 0.45);
            controls.maxDistance = Math.max(fitDist * 2.4, 6);
            camera.lookAt(initialTarget);
            controls.update();

            setStatus("ready");
            renderer.render(scene, camera);
            requestRender();
          },
          () => {
            if (cancelled) return;
            setStatus("error");
            setErrorReason(
              `No pudimos abrir el archivo 3D (${modelConfig.glbFilename}). Mostramos la foto del producto.`,
            );
          },
        );
      } catch {
        if (cancelled) return;
        setStatus("error");
        setErrorReason(
          `El archivo 3D (${modelConfig.glbFilename}) aún no está disponible en los recursos públicos.`,
        );
      }
    };

    void loadModel();

    return () => {
      cancelled = true;
      abortController.abort();
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener("change", handleControlsChange);
      controls.dispose();
      dracoLoader.dispose();
      if (modelGroup) {
        disposeObjectResources(modelGroup);
      }
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      viewerApiRef.current = null;
    };
  }, [modelConfig, product.id, product.name]);

  const handleRotateLeft = useCallback(() => {
    viewerApiRef.current?.rotateBy(-Math.PI / 6);
  }, []);

  const handleRotateRight = useCallback(() => {
    viewerApiRef.current?.rotateBy(Math.PI / 6);
  }, []);

  const handleZoomIn = useCallback(() => {
    viewerApiRef.current?.zoomBy(0.82);
  }, []);

  const handleZoomOut = useCallback(() => {
    viewerApiRef.current?.zoomBy(1.22);
  }, []);

  const handleResetView = useCallback(() => {
    viewerApiRef.current?.resetView();
  }, []);

  const isInteractiveReady = status === "ready";

  return (
    <div className="page pdp3d-page">
      <HeaderComponent
        cartCount={cartCount}
        favoriteCount={favoriteCount}
        onCartOpen={onCartOpen}
        onFavoritesOpen={onFavoritesOpen}
      />

      <main className="pdp3d-main">
        <div className="pdp3d-container">
          <div className="pdp3d-top-nav">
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
              href={detailPath}
              onClick={(event) => navigateTo(event, detailPath)}
            >
              <span>Volver a la ficha del producto</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <section className="pdp3d-card" aria-labelledby="pdp3d-heading">
            <header className="pdp3d-card-header">
              <div className="pdp3d-eyebrow">
                <CubeOutlineIcon />
                <span>VISTA INTERACTIVA</span>
              </div>
              <h1 id="pdp3d-heading">{product.name} en 3D</h1>
              <p className="pdp3d-subtitle">
                Gira el envase y acércate para explorar su etiqueta.
              </p>
            </header>

            <div className="pdp3d-stage">
              <span className="pdp3d-badge-360">VISTA 360°</span>
              {modelConfig?.isReferentialModel && (
                <span
                  className="pdp3d-badge-ref"
                  title={modelConfig.referentialNote}
                >
                  Modelo referencial
                </span>
              )}

              <div
                ref={hostRef}
                className={`pdp3d-canvas-host${isInteractiveReady ? " is-ready" : " is-hidden"}`}
              />

              {status === "loading" && (
                <div className="pdp3d-overlay" role="status" aria-live="polite">
                  <div className="pdp3d-spinner" aria-hidden="true" />
                  <p>Cargando vista 3D de {product.name}...</p>
                </div>
              )}

              {(status === "error" || status === "unsupported") && (
                <div className="pdp3d-fallback" role="status">
                  <div className="pdp3d-fallback-photo">
                    <img
                      src={`${assetBase}/${product.image}`}
                      alt={`${product.name} (${product.presentation})`}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="pdp3d-fallback-notice">
                    <strong>Vista 3D no disponible por el momento</strong>
                    <p>
                      {errorReason ||
                        "Mostramos la fotografía del producto mientras se incorpora el recurso interactivo."}
                    </p>
                    <a
                      className="pdp3d-fallback-btn"
                      href={detailPath}
                      onClick={(event) => navigateTo(event, detailPath)}
                    >
                      Volver a la ficha del producto
                    </a>
                  </div>
                </div>
              )}

              {isInteractiveReady && (
                <div
                  className="pdp3d-toolbar"
                  role="toolbar"
                  aria-label="Controles del visor 3D"
                >
                  <button
                    type="button"
                    aria-label="Girar a la izquierda"
                    title="Girar a la izquierda"
                    onClick={handleRotateLeft}
                  >
                    <RotateLeftIcon />
                  </button>
                  <button
                    type="button"
                    aria-label="Girar a la derecha"
                    title="Girar a la derecha"
                    onClick={handleRotateRight}
                  >
                    <RotateRightIcon />
                  </button>
                  <span className="pdp3d-toolbar-sep" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label="Acercar"
                    title="Acercar"
                    onClick={handleZoomIn}
                  >
                    <PlusIcon />
                  </button>
                  <button
                    type="button"
                    aria-label="Alejar"
                    title="Alejar"
                    onClick={handleZoomOut}
                  >
                    <MinusIcon />
                  </button>
                  <span className="pdp3d-toolbar-sep" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label="Restablecer vista inicial"
                    title="Restablecer vista inicial"
                    onClick={handleResetView}
                  >
                    <ResetViewIcon />
                  </button>
                </div>
              )}
            </div>

            <footer className="pdp3d-card-footer">
              <div className="pdp3d-footer-row">
                <div className="pdp3d-product-meta">
                  <span className="pdp3d-meta-icon" aria-hidden="true">
                    <CubeOutlineIcon />
                  </span>
                  <div className="pdp3d-meta-text">
                    <strong>
                      {product.name} · {product.presentation}
                    </strong>
                    {modelConfig?.isReferentialModel ? (
                      <span className="pdp3d-meta-label is-referential">
                        <b>Modelo referencial</b>
                        {modelConfig.referentialNote ? ` · ${modelConfig.referentialNote}` : ""}
                      </span>
                    ) : (
                      <span className="pdp3d-meta-label">Modelo del producto</span>
                    )}
                  </div>
                </div>

                <a
                  className="pdp3d-return-cta"
                  href={detailPath}
                  onClick={(event) => navigateTo(event, detailPath)}
                >
                  <ReturnBoxIcon />
                  <span>Volver a la ficha del producto</span>
                </a>
              </div>

              <p className="pdp3d-helper-caption">
                Arrastra para girar. Usa la rueda o dos dedos para acercar.
              </p>
            </footer>
          </section>
        </div>
      </main>

      <FooterComponent showNewsletter={false} />
    </div>
  );
}
