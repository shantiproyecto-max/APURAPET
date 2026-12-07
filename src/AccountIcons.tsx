export function Sparks({ className = "" }: { className?: string }) {
  return (
    <svg className={`acc-sparks ${className}`} viewBox="0 0 46 42" fill="none" aria-hidden="true">
      <rect x="6" y="16" width="6" height="16" rx="3" transform="rotate(-38 6 16)" fill="#F6B318" />
      <rect x="19" y="4" width="6" height="17" rx="3" transform="rotate(6 19 4)" fill="#F6B318" />
      <rect x="33" y="12" width="5.5" height="14" rx="2.75" transform="rotate(42 33 12)" fill="#F6B318" />
    </svg>
  );
}

export function HomeNavIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M3.5 9.8 11 3.6l7.5 6.2V18a1.2 1.2 0 0 1-1.2 1.2h-4.2v-4.8H8.9v4.8H4.7A1.2 1.2 0 0 1 3.5 18V9.8Z" strokeLinejoin="round" />
    </svg>
  );
}

export function OrdersNavIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="5" y="4" width="12" height="14.5" rx="2" />
      <path d="M8.2 4V2.8h5.6V4M8 9h6M8 12.2h6M8 15.4h4" strokeLinecap="round" />
    </svg>
  );
}

export function PetsNavIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <circle cx="6.2" cy="8.2" r="1.7" />
      <circle cx="11" cy="6.2" r="1.8" />
      <circle cx="15.8" cy="8.2" r="1.7" />
      <path d="M11 10.6c-2.9 0-5 2-5 4.4 0 1.6 1.2 2.7 2.7 2.7.9 0 1.5-.4 2.3-.4s1.4.4 2.3.4c1.5 0 2.7-1.1 2.7-2.7 0-2.4-2.1-4.4-5-4.4Z" />
    </svg>
  );
}

export function HeartNavIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 22 22" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M11 18.6S3.8 13.7 3.8 8.3a4.1 4.1 0 0 1 7.2-2.7 4.1 4.1 0 0 1 7.2 2.7c0 5.4-7.2 10.3-7.2 10.3Z" strokeLinejoin="round" />
    </svg>
  );
}

export function PinNavIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M11 19.2s-5.6-4.8-5.6-9.7a5.6 5.6 0 1 1 11.2 0c0 4.9-5.6 9.7-5.6 9.7Z" strokeLinejoin="round" />
      <circle cx="11" cy="9.5" r="2" />
    </svg>
  );
}

export function CardNavIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="2.8" y="5" width="16.4" height="12" rx="2.2" />
      <path d="M2.8 9.2h16.4M6.2 13.6h4" strokeLinecap="round" />
    </svg>
  );
}

export function ReorderNavIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4.5 9.2A7 7 0 0 1 16.7 6l1.5 1.5M17.5 12.8A7 7 0 0 1 5.3 16l-1.5-1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18.2 4.5v3h-3M3.8 17.5v-3h3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BellNavIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M16.5 14.5H5.5c1-1.3 1.5-2.6 1.5-4.8a4 4 0 1 1 8 0c0 2.2.5 3.5 1.5 4.8ZM9.2 17.2a2 2 0 0 0 3.6 0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LogoutNavIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M9 4.5H5.5A1.5 1.5 0 0 0 4 6v10a1.5 1.5 0 0 0 1.5 1.5H9M13.5 7.5 17 11l-3.5 3.5M8.5 11H17" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UserFieldIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="10" cy="6.6" r="3" />
      <path d="M4.2 16.6a5.8 5.8 0 0 1 11.6 0" strokeLinecap="round" />
    </svg>
  );
}

export function MailFieldIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="2.8" y="4.5" width="14.4" height="11" rx="2.2" />
      <path d="m3.5 5.8 6.5 5 6.5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LockFieldIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="4" y="8.5" width="12" height="8.5" rx="2.2" />
      <path d="M6.8 8.5V6.4a3.2 3.2 0 0 1 6.4 0v2.1" strokeLinecap="round" />
    </svg>
  );
}

export function EyeToggleIcon({ visible }: { visible: boolean }) {
  if (visible) {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M2.2 10s2.8-5 7.8-5 7.8 5 7.8 5-2.8 5-7.8 5-7.8-5-7.8-5Z" strokeLinejoin="round" />
        <circle cx="10" cy="10" r="2.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M3 3l14 14" strokeLinecap="round" />
      <path d="M8.4 5.2A7.7 7.7 0 0 1 10 5c5 0 7.8 5 7.8 5a13.2 13.2 0 0 1-2.8 3.4M6 6.7A13.3 13.3 0 0 0 2.2 10s2.8 5 7.8 5c1.2 0 2.3-.3 3.2-.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TrashActionIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M3.8 5.5h12.4M7.5 5.5V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5" strokeLinecap="round" />
      <path d="M5.5 5.5l.8 10.2a1.4 1.4 0 0 0 1.4 1.3h4.6a1.4 1.4 0 0 0 1.4-1.3l.8-10.2" strokeLinejoin="round" />
      <path d="M8.5 8.8v5M11.5 8.8v5" strokeLinecap="round" />
    </svg>
  );
}

export function PencilActionIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M13.8 3.6a1.8 1.8 0 0 1 2.6 2.6L7.2 15.4l-3.6.9.9-3.6 9.3-9.1Z" strokeLinejoin="round" />
    </svg>
  );
}

export function CheckMiniIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
      <path d="M3.2 8.4 6.5 11.6 12.8 4.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BrandBadgeLogo({ brand }: { brand: "Visa" | "Mastercard" | "Amex" | "Yape" | "Plin" }) {
  if (brand === "Visa") {
    return (
      <span className="acc-pay-brand-pill is-visa" aria-label="Visa">
        VISA
      </span>
    );
  }
  if (brand === "Mastercard") {
    return (
      <span className="acc-pay-brand-pill is-mc" aria-label="Mastercard">
        <i />
        <i />
      </span>
    );
  }
  if (brand === "Amex") {
    return (
      <span className="acc-pay-brand-pill is-amex" aria-label="American Express">
        AMEX
      </span>
    );
  }
  if (brand === "Yape") {
    return (
      <span className="acc-pay-brand-pill is-yape" aria-label="Yape">
        yape
      </span>
    );
  }
  return (
    <span className="acc-pay-brand-pill is-plin" aria-label="Plin">
      plin
    </span>
  );
}

export function ProfileUserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M5.4 19.4a6.6 6.6 0 0 1 13.2 0" strokeLinecap="round" />
    </svg>
  );
}

export function CameraBadgeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path
        d="M3.2 7.4a1.6 1.6 0 0 1 1.6-1.6h1.9l1.1-1.6h4.4l1.1 1.6h1.9a1.6 1.6 0 0 1 1.6 1.6v7.2a1.6 1.6 0 0 1-1.6 1.6H4.8a1.6 1.6 0 0 1-1.6-1.6V7.4Z"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="11" r="2.7" />
    </svg>
  );
}
