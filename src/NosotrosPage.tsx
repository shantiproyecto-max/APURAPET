import {
  type ComponentType,
  type MouseEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  type ChatMessage,
  type ProductSummary,
  type TeamMember,
  nosotrosTeam,
  replyHuellaGuia,
} from "./nosotrosData";
import OrientationConsultModal from "./OrientationConsultModal";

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

function SparkleRays({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="42"
      height="42"
      viewBox="0 0 42 42"
      fill="none"
      aria-hidden="true"
    >
      <path d="M9 19L4 6" stroke="#F8B400" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M18 15L22 3" stroke="#F8B400" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M24 23L37 18" stroke="#F8B400" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

const quickQuestions = [
  "¿Cómo cuido el pelaje de mi mascota?",
  "¿Dónde están los tutoriales?",
  "¿Cuánto cuesta el envío?",
  "¿Qué producto puedo explorar?",
];

function NosotrosProfileOverlay({
  assetBase,
  memberIndex,
  originRect,
  onSelectIndex,
  prepareCloseAndGetOriginRect,
  onCloseComplete,
  navigateTo,
}: {
  assetBase: string;
  memberIndex: number;
  originRect: DOMRect | null;
  onSelectIndex: (nextIndex: number) => void;
  prepareCloseAndGetOriginRect: () => DOMRect | null;
  onCloseComplete: () => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  const member: TeamMember = nosotrosTeam[memberIndex];
  const overlayRef = useRef<HTMLDivElement>(null);
  const avatarWrapRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [switching, setSwitching] = useState(false);
  const closingRef = useRef(false);
  const hasStartedMorphRef = useRef(false);
  const openRafRef = useRef<number | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const switchTimerRef = useRef<number | null>(null);
  const swipeStartX = useRef<number | null>(null);
  const memberIndexRef = useRef(memberIndex);
  memberIndexRef.current = memberIndex;

  const onSelectIndexRef = useRef(onSelectIndex);
  onSelectIndexRef.current = onSelectIndex;

  const prepareCloseRef = useRef(prepareCloseAndGetOriginRect);
  prepareCloseRef.current = prepareCloseAndGetOriginRect;

  const onCloseCompleteRef = useRef(onCloseComplete);
  onCloseCompleteRef.current = onCloseComplete;

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // FLIP open morph animation from exact clicked bubble (StrictMode-safe)
  useLayoutEffect(() => {
    const wrap = avatarWrapRef.current;
    hasStartedMorphRef.current = false;

    if (wrap) {
      wrap.style.transition = "none";
      wrap.style.transform = "";
      wrap.style.borderRadius = "50%";
      wrap.style.opacity = "1";
    }

    const toRect = wrap?.getBoundingClientRect();
    if (
      prefersReduced ||
      !wrap ||
      !originRect ||
      !toRect ||
      toRect.width < 10 ||
      toRect.height < 10 ||
      originRect.width < 4
    ) {
      if (wrap) {
        wrap.style.transition = "";
        wrap.style.transform = "";
      }
      hasStartedMorphRef.current = true;
      setRevealed(true);
      return;
    }

    const dx = originRect.left + originRect.width / 2 - (toRect.left + toRect.width / 2);
    const dy = originRect.top + originRect.height / 2 - (toRect.top + toRect.height / 2);
    const scale = Math.max(0.24, originRect.width / Math.max(1, toRect.width));

    wrap.style.borderRadius = "9999px";
    wrap.style.opacity = "1";
    wrap.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;

    // Commit initial bubble coordinates before launching fluid morph
    void wrap.getBoundingClientRect();

    openRafRef.current = window.requestAnimationFrame(() => {
      openRafRef.current = null;
      if (closingRef.current) return;
      hasStartedMorphRef.current = true;
      wrap.style.transition =
        "transform 430ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 430ms ease";
      wrap.style.transform = "translate3d(0, 0, 0) scale(1)";
      wrap.style.borderRadius = "50%";
      setRevealed(true);

      // Fail-safe final resting cleanup
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        if (!closingRef.current && avatarWrapRef.current) {
          avatarWrapRef.current.style.transition = "";
          avatarWrapRef.current.style.transform = "";
          avatarWrapRef.current.style.borderRadius = "50%";
          setRevealed(true);
        }
      }, 470);
    });

    return () => {
      if (openRafRef.current !== null) {
        window.cancelAnimationFrame(openRafRef.current);
        openRafRef.current = null;
      }
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
      if (!closingRef.current && wrap) {
        wrap.style.transition = "none";
        wrap.style.transform = "";
        wrap.style.borderRadius = "";
        wrap.style.opacity = "";
      }
      hasStartedMorphRef.current = false;
    };
  }, [originRect, prefersReduced]);

  // Fail-safe reveal guarantee: if open animation or rAF fails/stalls, always show full profile
  useEffect(() => {
    const revealGuard = window.setTimeout(() => {
      if (closingRef.current) return;
      setRevealed(true);
      const wrap = avatarWrapRef.current;
      if (!hasStartedMorphRef.current && wrap) {
        wrap.style.transition = "";
        wrap.style.transform = "";
        wrap.style.borderRadius = "50%";
        wrap.style.opacity = "1";
      }
    }, 120);
    return () => window.clearTimeout(revealGuard);
  }, []);

  const handleClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    // Release page scroll and cancel any pending open/switch animations immediately
    document.body.style.overflow = "";
    if (openRafRef.current !== null) {
      window.cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
      switchTimerRef.current = null;
    }

    setSwitching(false);
    setClosing(true);

    // Recover carousel position & ensure all carousel cards are visible BEFORE measuring target bubble
    const targetRect = prepareCloseRef.current();
    const wrap = avatarWrapRef.current;

    if (prefersReduced || !wrap || !targetRect) {
      onCloseCompleteRef.current();
      return;
    }

    // Read current visual box (safe even if user interrupted the opening transition mid-flight)
    const liveRect = wrap.getBoundingClientRect();
    wrap.style.transition = "none";
    wrap.style.transform = "none";
    const restRect = wrap.getBoundingClientRect();

    const startDx =
      liveRect.left + liveRect.width / 2 - (restRect.left + restRect.width / 2);
    const startDy =
      liveRect.top + liveRect.height / 2 - (restRect.top + restRect.height / 2);
    const startScale = Math.max(0.24, liveRect.width / Math.max(1, restRect.width));

    wrap.style.transform = `translate3d(${startDx.toFixed(1)}px, ${startDy.toFixed(1)}px, 0) scale(${startScale.toFixed(4)})`;
    wrap.style.borderRadius = "50%";
    void wrap.getBoundingClientRect();

    const endDx =
      targetRect.left + targetRect.width / 2 - (restRect.left + restRect.width / 2);
    const endDy =
      targetRect.top + targetRect.height / 2 - (restRect.top + restRect.height / 2);
    const endScale = Math.max(0.24, targetRect.width / Math.max(1, restRect.width));

    wrap.style.transition =
      "transform 350ms cubic-bezier(0.32, 0.72, 0, 1), border-radius 310ms ease, opacity 100ms ease 250ms";
    wrap.style.borderRadius = "9999px";
    wrap.style.transform = `translate3d(${endDx.toFixed(1)}px, ${endDy.toFixed(1)}px, 0) scale(${endScale.toFixed(4)})`;
    wrap.style.opacity = "0";

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onCloseCompleteRef.current();
    }, 365);
  }, [prefersReduced]);

  const goMember = useCallback(
    (nextIndex: number) => {
      if (closingRef.current) return;
      const wrapped = (nextIndex + nosotrosTeam.length) % nosotrosTeam.length;
      if (!prefersReduced) {
        if (switchTimerRef.current !== null) window.clearTimeout(switchTimerRef.current);
        setSwitching(true);
        switchTimerRef.current = window.setTimeout(() => {
          switchTimerRef.current = null;
          setSwitching(false);
        }, 240);
      }
      onSelectIndexRef.current(wrapped);
    },
    [prefersReduced],
  );

  const handleCloseRef = useRef(handleClose);
  handleCloseRef.current = handleClose;
  const goMemberRef = useRef(goMember);
  goMemberRef.current = goMember;

  // Lock body scroll & attach keyboard navigation ONLY for the overlay lifetime
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleCloseRef.current();
      if (event.key === "ArrowLeft") goMemberRef.current(memberIndexRef.current - 1);
      if (event.key === "ArrowRight") goMemberRef.current(memberIndexRef.current + 1);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKey);
      if (openRafRef.current !== null) window.cancelAnimationFrame(openRafRef.current);
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      if (switchTimerRef.current !== null) window.clearTimeout(switchTimerRef.current);
    };
  }, []);

  const counterLabel = `${String(memberIndex + 1).padStart(2, "0")} / ${String(nosotrosTeam.length).padStart(2, "0")}`;

  return (
    <div
      ref={overlayRef}
      className={`nosotros-profile-overlay theme-${member.theme}${revealed ? " is-revealed" : ""}${closing ? " is-closing" : ""}${switching ? " is-switching" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Perfil de ${member.fullName}`}
      onTouchStart={(event) => {
        swipeStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (swipeStartX.current === null) return;
        const endX = event.changedTouches[0]?.clientX ?? swipeStartX.current;
        const diff = swipeStartX.current - endX;
        if (Math.abs(diff) > 48) {
          goMember(memberIndex + (diff > 0 ? 1 : -1));
        }
        swipeStartX.current = null;
      }}
    >
      <div className="nosotros-profile-backdrop" aria-hidden="true" />
      {/* Ambient corner organic waves */}
      <div className="nosotros-profile-waves" aria-hidden="true">
        <svg
          className="nosotros-wave-tr"
          viewBox="0 0 360 220"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M40 160C95 30 220 -25 360 15V0H0V180C15 178 30 172 40 160Z"
            fill={member.waveColor}
            opacity="0"
          />
          <path
            d="M36 168C94 94 218 48 360 128L360 44C244 -14 102 32 16 146C4 162 22 186 36 168Z"
            fill={member.waveColor}
            opacity="0.72"
          />
        </svg>
        <svg
          className="nosotros-wave-bl"
          viewBox="0 0 420 220"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M0 40C120 28 240 82 365 220H0V40Z"
            fill={member.waveColor}
            opacity="0.75"
          />
        </svg>
        <svg
          className="nosotros-wave-br"
          viewBox="0 0 420 220"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M420 30C270 18 140 84 40 220H420V30Z"
            fill={member.waveColor}
            opacity="0.75"
          />
        </svg>
      </div>

      {/* Multi-layer floating 3D paws around perimeter */}
      <div className="nosotros-paws-layer" aria-hidden="true">
        {member.paws.map((paw, idx) => (
          <img
            key={`${member.id}-paw-${idx}`}
            src={`${assetBase}/${member.pawImage}`}
            alt=""
            className={`nosotros-paw-3d layer-${paw.layer}`}
            style={{
              top: paw.top,
              bottom: paw.bottom,
              left: paw.left,
              right: paw.right,
              width: `clamp(${Math.round(paw.size * 0.56)}px, ${(paw.size / 14).toFixed(2)}vw, ${paw.size}px)`,
              ["--paw-rot" as string]: `${paw.rotate}deg`,
              ["--paw-dur" as string]: paw.duration,
              ["--paw-delay" as string]: paw.delay,
            }}
          />
        ))}
      </div>

      <div className="nosotros-profile-top">
        <nav className="blogs-breadcrumb nosotros-profile-breadcrumb" aria-label="Ruta de navegación">
          <a
            href="/"
            onClick={(event) => {
              navigateTo(event, "/");
            }}
          >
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
          <button type="button" className="nosotros-crumb-btn" onClick={handleClose}>
            Nosotros
          </button>
        </nav>

        <button type="button" className="nosotros-back-btn" onClick={handleClose}>
          <span aria-hidden="true">←</span> Volver al equipo
        </button>
      </div>

      <div className="nosotros-profile-stage">
        {/* Left curved cream banner with FIRST NAME */}
        <div className="nosotros-name-left">
          <SparkleRays className="nosotros-sparkle-left" />
          <div className="nosotros-name-pill nosotros-name-pill-left">
            <span>{member.firstName}</span>
          </div>
        </div>

        {/* Center anchor: pastel organic blob locked directly behind morphing portrait */}
        <div className="nosotros-profile-center">
          <svg
            className="nosotros-profile-blob"
            viewBox="0 0 600 540"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M312 24C446 14 552 94 574 226C596 358 502 478 342 508C182 538 34 452 18 308C2 164 114 38 312 24Z"
              fill={member.blobColor}
            />
          </svg>

          <div className="nosotros-profile-avatar-wrap" ref={avatarWrapRef}>
            <img
              src={`${assetBase}/${member.image}`}
              alt={`${member.fullName} — ${member.role}`}
              className="nosotros-profile-avatar-img"
            />
          </div>
        </div>

        {/* Right curved cream banner with LAST NAME + role pill + bio */}
        <div className="nosotros-name-right-col">
          <SparkleRays className="nosotros-sparkle-top-right" />
          <div className="nosotros-name-pill nosotros-name-pill-right">
            <span>{member.lastName}</span>
          </div>

          <div className="nosotros-profile-info">
            <span
              className="nosotros-role-pill"
              style={{ backgroundColor: member.pillBg, color: member.pillText }}
            >
              {member.role}
            </span>
            <div className="nosotros-profile-bio-wrap">
              <p>{member.description}</p>
              <SparkleRays className="nosotros-sparkle-bio" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom controls: centered indicator dots + bottom-right prev/next stepper */}
      <div className="nosotros-profile-controls">
        <div className="nosotros-profile-dots" role="tablist" aria-label="Seleccionar integrante">
          {nosotrosTeam.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === memberIndex}
              aria-label={`Ver perfil de ${item.fullName}`}
              className={`nosotros-dot${idx === memberIndex ? " is-active" : ""}`}
              onClick={() => goMember(idx)}
            />
          ))}
        </div>

        <div className="nosotros-profile-stepper">
          <button
            type="button"
            className="nosotros-step-btn"
            aria-label="Integrante anterior"
            onClick={() => goMember(memberIndex - 1)}
          >
            ←
          </button>
          <span className="nosotros-step-count" aria-live="polite">
            {counterLabel}
          </span>
          <button
            type="button"
            className="nosotros-step-btn is-dark"
            aria-label="Siguiente integrante"
            onClick={() => goMember(memberIndex + 1)}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}

export default function NosotrosPage({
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
  const trackRef = useRef<HTMLDivElement>(null);
  const teamWrapRef = useRef<HTMLDivElement>(null);
  const avatarRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const chatLogRef = useRef<HTMLDivElement>(null);
  const swipeStartX = useRef<number | null>(null);
  const trackScrollRafRef = useRef<number | null>(null);
  const openedFromIndexRef = useRef<number>(0);
  const savedScrollLeftRef = useRef<number>(0);
  const hasReturnedFromProfileRef = useRef<boolean>(false);

  const [activeCarouselIndex, setActiveCarouselIndex] = useState(0);
  const [activeProfileIndex, setActiveProfileIndex] = useState<number | null>(null);
  const [profileSessionId, setProfileSessionId] = useState(0);
  const [originRect, setOriginRect] = useState<DOMRect | null>(null);

  const [consultOpen, setConsultOpen] = useState(false);

  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "¡Hola! Soy Huella Guía, tu asistente virtual de ApuraPet. Puedo darte consejos prácticos sobre el cuidado de tu mascota, orientarte con nuestras guías y recomendarte productos del catálogo. ¿En qué te ayudo hoy?",
    },
  ]);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    scrollPageTop();
    const timer = window.setTimeout(scrollPageTop, 0);
    const prevTitle = document.title;
    document.title = "Nosotros | ApuraPet";
    return () => {
      window.clearTimeout(timer);
      document.title = prevTitle;
      document.body.style.overflow = "";
      if (trackScrollRafRef.current !== null) {
        window.cancelAnimationFrame(trackScrollRafRef.current);
      }
    };
  }, [scrollPageTop]);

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
      const viewportBottom = window.innerHeight + 80;
      targets.forEach((node) => {
        if (node.classList.contains("is-in")) return;
        const rect = node.getBoundingClientRect();
        if (rect.top <= viewportBottom) {
          node.classList.add("is-in");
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

  // Guarantee scroll unlocked & team carousel visibly rendered on return from any profile
  useEffect(() => {
    if (activeProfileIndex !== null) return;
    document.body.style.overflow = "";
    if (hasReturnedFromProfileRef.current) {
      teamWrapRef.current?.classList.add("is-in");
      const track = trackRef.current;
      if (track) {
        track.style.scrollBehavior = "auto";
        track.scrollLeft = savedScrollLeftRef.current;
        void track.scrollLeft;
        track.style.scrollBehavior = "";
      }
    }
  }, [activeProfileIndex]);

  useEffect(() => {
    if (!consultOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConsultOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [consultOpen]);

  useEffect(() => {
    const log = chatLogRef.current;
    if (!log) return;
    log.scrollTop = log.scrollHeight;
  }, [messages]);

  const scrollCarouselTo = useCallback((index: number) => {
    const wrapped = (index + nosotrosTeam.length) % nosotrosTeam.length;
    setActiveCarouselIndex(wrapped);
    const btn = avatarRefs.current[wrapped];
    const track = trackRef.current;
    if (btn && track && track.scrollWidth > track.clientWidth + 2) {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const rawLeft = btn.offsetLeft - track.clientWidth / 2 + btn.clientWidth / 2;
      const targetLeft = Math.max(0, Math.min(maxScroll, rawLeft));
      track.scrollTo({
        left: targetLeft,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
  }, []);

  const syncCarouselFromTrackScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || activeProfileIndex !== null) return;
    if (track.scrollWidth <= track.clientWidth + 2) return;
    if (trackScrollRafRef.current !== null) return;

    trackScrollRafRef.current = window.requestAnimationFrame(() => {
      trackScrollRafRef.current = null;
      const trackRect = track.getBoundingClientRect();
      const centerX = trackRect.left + trackRect.width / 2;
      let closestIdx = 0;
      let closestDist = Number.POSITIVE_INFINITY;
      avatarRefs.current.forEach((btn, idx) => {
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        const dist = Math.abs(rect.left + rect.width / 2 - centerX);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }
      });
      setActiveCarouselIndex((prev) => (prev === closestIdx ? prev : closestIdx));
    });
  }, [activeProfileIndex]);

  const openProfile = (index: number) => {
    openedFromIndexRef.current = index;
    savedScrollLeftRef.current = trackRef.current?.scrollLeft ?? 0;
    teamWrapRef.current?.classList.add("is-in");
    const btn = avatarRefs.current[index];
    const imgWrap = btn?.querySelector<HTMLElement>(".nosotros-team-avatar-ring");
    setOriginRect(imgWrap ? imgWrap.getBoundingClientRect() : btn?.getBoundingClientRect() ?? null);
    setActiveCarouselIndex(index);
    setProfileSessionId((prev) => prev + 1);
    setActiveProfileIndex(index);
  };

  const prepareCloseAndGetOriginRect = useCallback(() => {
    hasReturnedFromProfileRef.current = true;
    const originIdx = openedFromIndexRef.current;
    const track = trackRef.current;
    if (track) {
      track.style.scrollBehavior = "auto";
      track.scrollLeft = savedScrollLeftRef.current;
      void track.scrollLeft;
      track.style.scrollBehavior = "";
    }
    teamWrapRef.current?.classList.add("is-in");
    setActiveCarouselIndex(originIdx);

    const btn = avatarRefs.current[originIdx];
    const imgWrap = btn?.querySelector<HTMLElement>(".nosotros-team-avatar-ring");
    return imgWrap ? imgWrap.getBoundingClientRect() : btn?.getBoundingClientRect() ?? null;
  }, []);

  const handleProfileCloseComplete = useCallback(() => {
    document.body.style.overflow = "";
    setActiveProfileIndex(null);
  }, []);

  const sendChatMessage = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: "user",
      text: trimmed,
    };
    const reply = replyHuellaGuia(trimmed, products, messages);
    const botMsg: ChatMessage = {
      id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: "bot",
      text: reply.text,
      links: reply.links,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setChatInput("");
  };

  return (
    <div className="page nosotros-page" ref={pageRef}>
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
            Nosotros
          </span>
        </nav>
      </div>

      {/* Hero banner */}
      <section className="nosotros-hero">
        <div className="nosotros-hero-copy">
          <span className="nosotros-pill">Sobre ApuraPet</span>
          <h1 className="vac-title-enter">
            El cuidado
            <br />
            empieza con
            <br />
            una buena guía
          </h1>
          <p>Somos una marca peruana de higiene y cuidado para mascotas.</p>
        </div>
        <div className="nosotros-hero-media">
          <img
            src={`${assetBase}/nosotros-hero.png`}
            alt="Mujer sonriendo junto a su perro y su gato"
          />
        </div>
      </section>

      {/* Main content + Explora sidebar */}
      <main className="nosotros-main-grid">
        <div className="nosotros-main-col">
          {/* Nuestra historia */}
          <section className="nosotros-story vac-reveal" id="historia">
            <div className="nosotros-story-copy">
              <h2>Nuestra historia</h2>
              <p>
                ¿Qué producto elegir? ¿Cómo se usa? Creamos Huella Guía para acompañarte en esas
                decisiones.
              </p>
            </div>
            <div className="nosotros-story-callout">
              <SparkleRays className="nosotros-callout-rays" />
              <div className="nosotros-callout-icon" aria-hidden="true">
                <svg width="32" height="34" viewBox="0 0 32 34" fill="none">
                  <path
                    d="M16 3L28 7.5V15.5C28 23.2 22.8 29.2 16 31.5C9.2 29.2 4 23.2 4 15.5V7.5L16 3Z"
                    stroke="#0B5C44"
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M16 14.8C15.1 13.6 13.3 13.5 12.2 14.5C11.1 15.5 11.2 17.3 12.4 18.6L16 22L19.6 18.6C20.8 17.3 20.9 15.5 19.8 14.5C18.7 13.5 16.9 13.6 16 14.8Z"
                    stroke="#0B5C44"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p>Guías prácticas y confiables para el cuidado de tu mascota.</p>
            </div>
          </section>

          {/* Nuestro compromiso */}
          <section className="nosotros-commitment" id="compromiso">
            <h2 className="vac-reveal">Nuestro compromiso</h2>
            <div className="nosotros-commitment-grid">
              <article
                className="nosotros-commit-card is-yellow vac-reveal"
                style={{ ["--reveal-delay" as string]: "0ms" }}
              >
                <svg width="46" height="40" viewBox="0 0 46 40" fill="none" aria-hidden="true">
                  <path
                    d="M23 9C19 6 11 5.5 5 7.5V32.5C11 30.5 19 31 23 34C27 31 35 30.5 41 32.5V7.5C35 5.5 27 6 23 9Z"
                    stroke="#F2AE1C"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <path d="M23 9V34" stroke="#F2AE1C" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
                <h3>
                  Información
                  <br />
                  clara
                </h3>
                <span className="nosotros-commit-divider" aria-hidden="true" />
                <p>Contenido sencillo y confiable para tomar mejores decisiones.</p>
              </article>

              <article
                className="nosotros-commit-card is-coral vac-reveal"
                style={{ ["--reveal-delay" as string]: "80ms" }}
              >
                <svg width="42" height="44" viewBox="0 0 42 44" fill="none" aria-hidden="true">
                  <rect
                    x="7"
                    y="8"
                    width="28"
                    height="31"
                    rx="4"
                    stroke="#E7643B"
                    strokeWidth="2.4"
                  />
                  <rect
                    x="14"
                    y="4"
                    width="14"
                    height="7"
                    rx="2.5"
                    fill="#FFE1D6"
                    stroke="#E7643B"
                    strokeWidth="2.4"
                  />
                  <path d="M13 18H15M19 18H29" stroke="#E7643B" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M13 25H15M19 25H29" stroke="#E7643B" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M13 32H15M19 32H25" stroke="#E7643B" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
                <h3>
                  Guías
                  <br />
                  paso a paso
                </h3>
                <span className="nosotros-commit-divider" aria-hidden="true" />
                <p>Instrucciones prácticas para usar los productos de forma segura y efectiva.</p>
              </article>

              <article
                className="nosotros-commit-card is-blue vac-reveal"
                style={{ ["--reveal-delay" as string]: "160ms" }}
              >
                <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
                  <path
                    d="M12 6V16C12 20.4 15.6 24 20 24C24.4 24 28 20.4 28 16V6"
                    stroke="#3C97D3"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M9 6H14M26 6H31"
                    stroke="#3C97D3"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M20 24V29C20 34 23.5 37.5 28.5 37.5C33 37.5 36.5 34 36.5 29.5V23"
                    stroke="#3C97D3"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <circle cx="36.5" cy="19.5" r="3.5" stroke="#3C97D3" strokeWidth="2.4" />
                </svg>
                <h3>
                  Orientación
                  <br />
                  veterinaria
                </h3>
                <span className="nosotros-commit-divider" aria-hidden="true" />
                <p>Recomendaciones generales con respaldo profesional.</p>
              </article>
            </div>
          </section>
        </div>

        {/* Right sidebar: Explora Huella Guía */}
        <aside className="nosotros-sidebar" aria-label="Explora Huella Guía">
          <h2 className="vac-reveal">Explora Huella Guía</h2>

          <a
            href="/aprende/videotutoriales"
            className="nosotros-explore-card vac-reveal"
            style={{ ["--reveal-delay" as string]: "40ms" }}
            onClick={(event) => navigateTo(event, "/aprende/videotutoriales")}
          >
            <img src={`${assetBase}/nosotros-videotutoriales.png`} alt="" />
            <div className="nosotros-explore-copy">
              <strong>Videotutoriales</strong>
              <span>Aprende a usar y aprovechar nuestros productos.</span>
            </div>
            <span className="nosotros-explore-arrow" aria-hidden="true">
              →
            </span>
          </a>

          <a
            href="/aprende/blogs"
            className="nosotros-explore-card vac-reveal"
            style={{ ["--reveal-delay" as string]: "100ms" }}
            onClick={(event) => navigateTo(event, "/aprende/blogs")}
          >
            <img src={`${assetBase}/nosotros-blogs.png`} alt="" />
            <div className="nosotros-explore-copy">
              <strong>Blogs</strong>
              <span>Consejos prácticos para su higiene y bienestar.</span>
            </div>
            <span className="nosotros-explore-arrow" aria-hidden="true">
              →
            </span>
          </a>

          <div
            className="nosotros-consult-box vac-reveal"
            style={{ ["--reveal-delay" as string]: "160ms" }}
          >
            <SparkleRays className="nosotros-consult-rays" />
            <svg width="46" height="44" viewBox="0 0 46 44" fill="none" aria-hidden="true">
              <path
                d="M12 6V16C12 20.4 15.6 24 20 24C24.4 24 28 20.4 28 16V6"
                stroke="#0B5C44"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <path
                d="M9 6H14M26 6H31"
                stroke="#0B5C44"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <path
                d="M20 24V29C20 34 23.5 37.5 28.5 37.5C33 37.5 36.5 34 36.5 29.5V23"
                stroke="#0B5C44"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <circle cx="36.5" cy="19.5" r="3.5" stroke="#0B5C44" strokeWidth="2.3" />
            </svg>
            <h3>
              ¿Necesitas
              <br />
              orientación?
            </h3>
            <p>Te ayudamos a elegir el producto ideal para tu mascota.</p>
            <button
              type="button"
              className="nosotros-consult-btn"
              onClick={() => {
                setConsultOpen(true);
              }}
            >
              Consultar <span aria-hidden="true">→</span>
            </button>
          </div>
        </aside>
      </main>

      {/* Team Carousel Section */}
      <section className="nosotros-team-section" aria-label="El equipo detrás de Huella Guía">
        <div className="nosotros-team-head vac-reveal">
          <div>
            <h2>
              El equipo detrás de Huella Guía
              <SparkleRays className="nosotros-team-rays" />
            </h2>
            <p>Diseñamos esta web para acompañarte en el cuidado de tu mascota.</p>
          </div>
          <div className="nosotros-team-nav">
            <button
              type="button"
              className="nosotros-carousel-arrow"
              aria-label="Integrante anterior"
              onClick={() => scrollCarouselTo(activeCarouselIndex - 1)}
            >
              ←
            </button>
            <button
              type="button"
              className="nosotros-carousel-arrow"
              aria-label="Siguiente integrante"
              onClick={() => scrollCarouselTo(activeCarouselIndex + 1)}
            >
              →
            </button>
          </div>
        </div>

        <div className="nosotros-team-track-wrap vac-reveal" ref={teamWrapRef}>
          <div
            ref={trackRef}
            className="nosotros-team-track"
            onScroll={syncCarouselFromTrackScroll}
            onTouchStart={(event) => {
              swipeStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const track = trackRef.current;
              // When track overflows horizontally, let native scroll-snap + onScroll sync handle swipes
              if (track && track.scrollWidth > track.clientWidth + 2) {
                swipeStartX.current = null;
                return;
              }
              if (swipeStartX.current === null) return;
              const endX = event.changedTouches[0]?.clientX ?? swipeStartX.current;
              const diff = swipeStartX.current - endX;
              if (Math.abs(diff) > 36) {
                scrollCarouselTo(activeCarouselIndex + (diff > 0 ? 1 : -1));
              }
              swipeStartX.current = null;
            }}
          >
            {nosotrosTeam.map((member, index) => (
              <button
                key={member.id}
                ref={(node) => {
                  avatarRefs.current[index] = node;
                }}
                type="button"
                className={`nosotros-team-card${
                  activeCarouselIndex === index ? " is-highlighted" : ""
                }`}
                onClick={() => openProfile(index)}
                aria-label={`Ver perfil de ${member.fullName}, ${member.role}`}
              >
                <span
                  className="nosotros-team-avatar-ring"
                  style={{ backgroundColor: member.blobColor }}
                >
                  <img
                    src={`${assetBase}/${member.image}`}
                    alt={member.fullName}
                    className="nosotros-team-avatar-img"
                  />
                </span>
                <strong>{member.fullName}</strong>
                <span>{member.role}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Functional Orientation Chatbot */}
      <section className="nosotros-chat-section vac-reveal" id="ayudante" aria-label="Chat de orientación Huella Guía">
        <div className="nosotros-chat-intro">
          <span className="nosotros-chat-badge">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M21 11.5C21 16.19 16.97 20 12 20C10.56 20 9.19 19.68 7.98 19.12L3 20.5L4.42 16.09C3.52 14.76 3 13.19 3 11.5C3 6.81 7.03 3 12 3C16.97 3 21 6.81 21 11.5Z"
                stroke="#0B5C44"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            Chat de orientación
          </span>
          <h2>
            ¿En qué podemos
            <br />
            ayudarte?
          </h2>
          <p>
            Pregunta sobre el cuidado de tu mascota, productos, videotutoriales, envíos o pedidos.
            Escribe tu consulta o elige una pregunta rápida.
          </p>
        </div>

        <div className="nosotros-chat-window">
          <div className="nosotros-chat-header">
            <span className="nosotros-chat-header-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  transform="translate(0 0.25)"
                  d="M21 11.5C21 16.19 16.97 20 12 20C10.56 20 9.19 19.68 7.98 19.12L3 20.5L4.42 16.09C3.52 14.76 3 13.19 3 11.5C3 6.81 7.03 3 12 3C16.97 3 21 6.81 21 11.5Z"
                  stroke="#E8F6EE"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="nosotros-chat-header-copy">
              <strong>Huella Guía</strong>
              <span className="nosotros-chat-header-subtitle">Asistente virtual de ApuraPet</span>
            </div>
          </div>

          <div className="nosotros-chat-log" ref={chatLogRef} aria-live="polite">
            {messages.map((msg) => (
              <div key={msg.id} className={`nosotros-chat-msg is-${msg.sender}`}>
                <p>{msg.text}</p>
                {msg.links && msg.links.length > 0 && (
                  <div className="nosotros-chat-links">
                    {msg.links.map((link) => (
                      <a
                        key={`${msg.id}-${link.href}-${link.label}`}
                        href={link.href}
                        onClick={(event) => navigateTo(event, link.href)}
                      >
                        {link.label} →
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="nosotros-chat-quick" aria-label="Preguntas rápidas">
            {quickQuestions.map((question) => (
              <button
                key={question}
                type="button"
                className="nosotros-quick-chip"
                onClick={() => sendChatMessage(question)}
              >
                {question}
              </button>
            ))}
          </div>

          <form
            className="nosotros-chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              sendChatMessage(chatInput);
            }}
          >
            <input
              type="text"
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              placeholder="Escribe tu pregunta..."
              aria-label="Escribe tu pregunta para Huella Guía"
            />
            <button type="submit" disabled={!chatInput.trim()}>
              Enviar <span aria-hidden="true">→</span>
            </button>
          </form>

          <small className="nosotros-chat-disclaimer">
            Respuestas automáticas. No compartas datos personales.
          </small>
        </div>
      </section>

      {/* Bottom Encuentra el cuidado ideal CTA banner */}
      <section className="nosotros-ideal-cta vac-reveal">
        <img src={`${assetBase}/e8c7c.png`} alt="" className="nosotros-ideal-icon" />
        <h2>
          Encuentra el
          <br />
          cuidado ideal
        </h2>
        <span className="nosotros-ideal-sep" aria-hidden="true" />
        <p>
          Responde unas preguntas rápidas y te recomendamos las mejores opciones para tu mascota.
        </p>
        <a
          className="nosotros-ideal-btn"
          href="/encuentra-el-ideal"
          onClick={(event) => navigateTo(event, "/encuentra-el-ideal")}
        >
          Empezar ahora <span aria-hidden="true">→</span>
        </a>
      </section>

      <FooterComponent showNewsletter={true} />

      {/* Expanded 3D Morphing Team Profile Overlay */}
      {activeProfileIndex !== null && (
        <NosotrosProfileOverlay
          key={profileSessionId}
          assetBase={assetBase}
          memberIndex={activeProfileIndex}
          originRect={originRect}
          onSelectIndex={setActiveProfileIndex}
          prepareCloseAndGetOriginRect={prepareCloseAndGetOriginRect}
          onCloseComplete={handleProfileCloseComplete}
          navigateTo={navigateTo}
        />
      )}

      <OrientationConsultModal
        open={consultOpen}
        onClose={() => setConsultOpen(false)}
        titleId="nosotros-consult-title"
        title="¿Necesitas orientación?"
        badgeText="Orientación ApuraPet"
        reason="Orientación general desde Nosotros"
        source="nosotros"
        promptLabel="Cuéntanos sobre tu mascota"
        placeholder="Ej. Tengo un perro cachorro de 4 meses y busco un shampoo suave..."
      />
    </div>
  );
}
