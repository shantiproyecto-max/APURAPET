import { useEffect, useRef, useState, type FormEvent } from "react";
import { isValidEmail, retryOrientationEmail, submitOrientation } from "./emailApi";

type OrientationConsultModalProps = {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  reason: string;
  source: string;
  promptLabel: string;
  placeholder: string;
  successMessage?: string;
  badgeText?: string;
};

type FormErrors = {
  fullName?: string;
  email?: string;
  message?: string;
  acceptPrivacy?: string;
  submit?: string;
};

export default function OrientationConsultModal({
  open,
  onClose,
  titleId,
  title,
  reason,
  source,
  promptLabel,
  placeholder,
  successMessage,
  badgeText = "Orientación veterinaria ApuraPet",
}: OrientationConsultModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [submitting, setSubmitting] = useState(false);
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const [savedEmail, setSavedEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [emailWarning, setEmailWarning] = useState("");
  const [retryingEmail, setRetryingEmail] = useState(false);

  const lockRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitting(false);
    setSavedCode(null);
    setSavedEmail("");
    setEmailSent(false);
    setEmailWarning("");
    setRetryingEmail(false);
    lockRef.current = false;
  }, [open, source]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (lockRef.current || submitting) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();
    const nextErrors: FormErrors = {};

    if (cleanName.length < 2) {
      nextErrors.fullName = "Ingresa tu nombre completo (mínimo 2 caracteres).";
    }
    if (!isValidEmail(cleanEmail)) {
      nextErrors.email = "Ingresa un correo electrónico válido.";
    }
    if (!cleanMessage) {
      nextErrors.message = "Escribe tu consulta para que podamos orientarte.";
    } else if (cleanMessage.length > 500) {
      nextErrors.message = "El mensaje no puede superar los 500 caracteres.";
    }
    if (!acceptPrivacy) {
      nextErrors.acceptPrivacy = "Debes aceptar la Política de privacidad para continuar.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    lockRef.current = true;
    setSubmitting(true);
    setErrors({});

    try {
      const res = await submitOrientation({
        fullName: cleanName,
        email: cleanEmail,
        reason,
        message: cleanMessage,
        source,
        acceptedPrivacyPolicy: true,
      });

      if (!res.saved || !res.trackingCode) {
        setErrors({
          submit:
            res.message ||
            "No pudimos registrar tu consulta en este momento. Intenta nuevamente.",
        });
        return;
      }

      setSavedCode(res.trackingCode);
      setSavedEmail(cleanEmail);
      setEmailSent(res.emailSent);
      setEmailWarning(
        res.emailSent
          ? ""
          : res.warning ||
              "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
      );
      setFullName("");
      setEmail("");
      setMessage("");
      setAcceptPrivacy(false);
    } finally {
      lockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleRetryEmail = async () => {
    if (!savedCode || retryingEmail) return;
    setRetryingEmail(true);
    try {
      const res = await retryOrientationEmail(savedCode);
      if (res.emailSent) {
        setEmailSent(true);
        setEmailWarning("");
      } else {
        setEmailWarning(
          res.warning ||
              "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
        );
      }
    } finally {
      setRetryingEmail(false);
    }
  };

  return (
    <div className="product-detail-backdrop" role="presentation" onClick={onClose}>
      <section
        className="product-detail-modal vac-consult-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="detail-close"
          type="button"
          aria-label="Cerrar consulta"
          onClick={onClose}
        >
          ×
        </button>

        <div>
          <span className="vac-consult-eyebrow">{badgeText}</span>
          <h2 id={titleId}>{title}</h2>

          {savedCode ? (
            <div className="vac-consult-result" role="status">
              <div className="vac-consult-code-box">
                <small>Código de seguimiento</small>
                <strong className="vac-consult-tracking-code">{savedCode}</strong>
              </div>

              {emailSent ? (
                <p>
                  {successMessage ||
                    `¡Listo! Recibimos tu consulta y enviamos el correo de confirmación con tu código de seguimiento a ${savedEmail}.`}
                </p>
              ) : (
                <div className="vac-consult-warning-box" role="alert">
                  <p>
                    {emailWarning ||
                      "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación"}
                  </p>
                  <button
                    type="button"
                    className="vac-consult-retry-btn"
                    disabled={retryingEmail}
                    onClick={handleRetryEmail}
                  >
                    {retryingEmail ? "Reintentando envío..." : "Reintentar envío de correo"}
                  </button>
                </div>
              )}

              <div className="vac-consult-result-actions">
                <button
                  type="button"
                  className="vac-consult-btn"
                  onClick={onClose}
                >
                  Cerrar <span className="vac-consult-btn-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          ) : (
            <form className="vac-consult-form" onSubmit={handleSubmit} noValidate>
              <label>
                Nombre completo
                <input
                  type="text"
                  placeholder="Ej. María Torres"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((c) => ({ ...c, fullName: undefined }));
                  }}
                />
                {errors.fullName && (
                  <small className="vac-consult-error" role="alert">
                    {errors.fullName}
                  </small>
                )}
              </label>

              <label>
                Tu correo
                <input
                  type="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((c) => ({ ...c, email: undefined }));
                  }}
                />
                {errors.email && (
                  <small className="vac-consult-error" role="alert">
                    {errors.email}
                  </small>
                )}
              </label>

              <label>
                {promptLabel}
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder={placeholder}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) setErrors((c) => ({ ...c, message: undefined }));
                  }}
                />
                {errors.message && (
                  <small className="vac-consult-error" role="alert">
                    {errors.message}
                  </small>
                )}
              </label>

              <label className="vac-consult-privacy-row">
                <input
                  type="checkbox"
                  checked={acceptPrivacy}
                  onChange={(e) => {
                    setAcceptPrivacy(e.target.checked);
                    if (errors.acceptPrivacy) {
                      setErrors((c) => ({ ...c, acceptPrivacy: undefined }));
                    }
                  }}
                />
                <span className="vac-consult-privacy-text">
                  Acepto el tratamiento de mis datos según la Política de privacidad de ApuraPet.
                </span>
              </label>
              {errors.acceptPrivacy && (
                <small className="vac-consult-error" role="alert">
                  {errors.acceptPrivacy}
                </small>
              )}

              {errors.submit && (
                <small className="vac-consult-error" role="alert">
                  {errors.submit}
                </small>
              )}

              <button className="vac-consult-btn" type="submit" disabled={submitting}>
                {submitting ? "Enviando..." : "Enviar consulta"}{" "}
                <span className="vac-consult-btn-arrow" aria-hidden="true">→</span>
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
