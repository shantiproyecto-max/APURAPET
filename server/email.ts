import nodemailer from "nodemailer";
import type { DemoOrderEmailRecord, OrientationRecord } from "./store.ts";

export type EmailProviderKind = "brevo" | "smtp" | "resend";

export type EmailSendResult =
  | { sent: true; provider: EmailProviderKind; messageId?: string }
  | { sent: false; code: "EMAIL_NOT_CONFIGURED" | "EMAIL_DELIVERY_FAILED"; technicalError: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmailAddress(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return trimmed.length >= 5 && trimmed.length <= 180 && EMAIL_REGEX.test(trimmed);
}

function stripHeaderLineBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSoles(amount: number): string {
  return `S/ ${Number(amount || 0).toFixed(2)}`;
}

export type ResolvedEmailConfig = {
  provider: EmailProviderKind | null;
  fromName: string;
  fromEmail: string;
  brevoApiKey: string;
  resendApiKey: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
};

function extractEmailAddress(rawValue: string): string {
  const trimmed = rawValue.trim();
  const angleMatch = trimmed.match(/<([^<>]+)>/);
  const candidate = (angleMatch ? angleMatch[1] : trimmed).trim();
  return isValidEmailAddress(candidate) ? candidate : "";
}

export function resolveEmailConfig(): ResolvedEmailConfig {
  const fromName = stripHeaderLineBreaks(process.env.MAIL_FROM_NAME || "ApuraPet") || "ApuraPet";
  const smtpHost = (process.env.SMTP_HOST || "").trim();
  const smtpPort = Number.parseInt(process.env.SMTP_PORT || "587", 10) || 587;
  const smtpSecure =
    (process.env.SMTP_SECURE || "").trim().toLowerCase() === "true" || smtpPort === 465;
  const smtpUser = (process.env.SMTP_USER || "").trim();
  const smtpPass = (process.env.SMTP_PASS || "").trim();
  const brevoApiKey = (process.env.BREVO_API_KEY || "").trim();
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();

  const rawFromEmail = (process.env.MAIL_FROM_EMAIL || "").trim();
  const fromEmail =
    extractEmailAddress(rawFromEmail) || extractEmailAddress(smtpUser);

  let provider: EmailProviderKind | null = null;
  if (brevoApiKey && fromEmail) {
    provider = "brevo";
  } else if (smtpHost && smtpUser && smtpPass && fromEmail) {
    provider = "smtp";
  } else if (resendApiKey && fromEmail) {
    provider = "resend";
  }

  return {
    provider,
    fromName,
    fromEmail,
    brevoApiKey,
    resendApiKey,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
  };
}

async function sendViaBrevo(
  cfg: ResolvedEmailConfig,
  payload: { to: string; subject: string; html: string; text: string },
): Promise<EmailSendResult> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "api-key": cfg.brevoApiKey,
    },
    body: JSON.stringify({
      sender: { name: cfg.fromName, email: cfg.fromEmail },
      to: [{ email: payload.to }],
      subject: payload.subject,
      htmlContent: payload.html,
      textContent: payload.text,
    }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    return {
      sent: false,
      code: "EMAIL_DELIVERY_FAILED",
      technicalError: `Brevo HTTP ${response.status}: ${bodyText.slice(0, 400)}`,
    };
  }
  const data = (await response.json().catch(() => ({}))) as { messageId?: string };
  return { sent: true, provider: "brevo", messageId: data.messageId };
}

async function sendViaSmtp(
  cfg: ResolvedEmailConfig,
  payload: { to: string; subject: string; html: string; text: string },
): Promise<EmailSendResult> {
  const transporter = nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpSecure,
    auth: {
      user: cfg.smtpUser,
      pass: cfg.smtpPass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  const info = await transporter.sendMail({
    from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
    to: payload.to,
    subject: payload.subject,
    html: payload.html,
    text: payload.text,
  });

  return { sent: true, provider: "smtp", messageId: info.messageId };
}

async function sendViaResend(
  cfg: ResolvedEmailConfig,
  payload: { to: string; subject: string; html: string; text: string },
): Promise<EmailSendResult> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.resendApiKey}`,
    },
    body: JSON.stringify({
      from: `${cfg.fromName} <${cfg.fromEmail}>`,
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    return {
      sent: false,
      code: "EMAIL_DELIVERY_FAILED",
      technicalError: `Resend HTTP ${response.status}: ${bodyText.slice(0, 400)}`,
    };
  }
  const data = (await response.json().catch(() => ({}))) as { id?: string };
  return { sent: true, provider: "resend", messageId: data.id };
}

async function sendRawEmail(payload: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const cfg = resolveEmailConfig();
  const safeTo = stripHeaderLineBreaks(payload.to);
  const safeSubject = stripHeaderLineBreaks(payload.subject);

  if (!cfg.provider) {
    const err =
      "Email provider not configured on server (set BREVO_API_KEY + MAIL_FROM_EMAIL, SMTP_* + MAIL_FROM_EMAIL, or RESEND_API_KEY + MAIL_FROM_EMAIL).";
    console.warn("[ApuraPet Email]", err);
    return { sent: false, code: "EMAIL_NOT_CONFIGURED", technicalError: err };
  }

  try {
    const cleanPayload = { ...payload, to: safeTo, subject: safeSubject };
    const result =
      cfg.provider === "brevo"
        ? await sendViaBrevo(cfg, cleanPayload)
        : cfg.provider === "smtp"
          ? await sendViaSmtp(cfg, cleanPayload)
          : await sendViaResend(cfg, cleanPayload);

    if (!result.sent) {
      console.warn("[ApuraPet Email] Delivery failed:", result.technicalError);
    }
    return result;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn("[ApuraPet Email] Exception sending email:", message);
    return { sent: false, code: "EMAIL_DELIVERY_FAILED", technicalError: message };
  }
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:24px;background:#fcf6ee;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#102b28;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:18px;border:1px solid #e6decb;overflow:hidden;">
      <tr>
        <td style="background:#0b5c44;padding:20px 28px;color:#fcf8f1;">
          <strong style="font-size:20px;letter-spacing:0.2px;">ApuraPet</strong>
          <div style="font-size:12px;opacity:0.88;margin-top:4px;">Cuidado e higiene para tu mascota</div>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          ${bodyHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px;background:#faf4eb;border-top:1px solid #efe7d8;font-size:12px;color:#5a6964;">
          Este mensaje fue enviado por ApuraPet. Sitio web en modo demostración.
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendNewsletterConfirmationEmail(recipientEmail: string): Promise<EmailSendResult> {
  const safeEmail = escapeHtml(recipientEmail);
  const subject = "Confirmación de suscripción · ApuraPet";
  const html = wrapEmailLayout(
    subject,
    `<h1 style="margin:0 0 12px;font-size:22px;color:#0b5c44;">¡Gracias por suscribirte a ApuraPet!</h1>
     <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">
       Confirmamos que tu correo <strong>${safeEmail}</strong> quedó registrado para recibir consejos de cuidado, novedades y promociones para tu mascota.
     </p>
     <p style="margin:0;font-size:14px;line-height:1.6;color:#415651;">
       Si no solicitaste esta suscripción o deseas dejar de recibir mensajes promocionales, puedes ajustarlo en cualquier momento desde Configuración en Mi cuenta.
     </p>`,
  );
  const text = [
    "ApuraPet - Confirmación de suscripción",
    "",
    `Confirmamos que tu correo (${recipientEmail}) quedó registrado para recibir consejos de cuidado, novedades y promociones para tu mascota.`,
    "Si deseas ajustar tus preferencias, puedes hacerlo desde Configuración en Mi cuenta.",
  ].join("\n");

  return sendRawEmail({ to: recipientEmail, subject, html, text });
}

export async function sendOrientationAckEmail(record: OrientationRecord): Promise<EmailSendResult> {
  const safeName = escapeHtml(record.fullName);
  const safeCode = escapeHtml(record.trackingCode);
  const safeReason = escapeHtml(record.reason);
  const safeMessage = escapeHtml(record.message).replace(/\n/g, "<br />");
  const subject = `Recibimos tu solicitud de orientación (${record.trackingCode}) · ApuraPet`;

  const html = wrapEmailLayout(
    subject,
    `<h1 style="margin:0 0 12px;font-size:22px;color:#0b5c44;">Hola, ${safeName}</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">
       Recibimos tu solicitud de orientación en ApuraPet. Nuestro equipo revisará tu consulta y te responderá pronto a este correo.
     </p>
     <div style="padding:14px 18px;border-radius:12px;background:#edf5ef;border:1px solid #cce3d4;margin-bottom:18px;">
       <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.6px;color:#0b5c44;font-weight:700;">Código de seguimiento</div>
       <div style="font-size:20px;font-weight:800;color:#0a2827;margin-top:4px;">${safeCode}</div>
     </div>
     <p style="margin:0 0 8px;font-size:14px;"><strong>Motivo:</strong> ${safeReason}</p>
     <p style="margin:0 0 6px;font-size:14px;"><strong>Tu consulta:</strong></p>
     <div style="padding:12px 14px;border-radius:10px;background:#faf4eb;font-size:14px;line-height:1.55;color:#2c413d;">
       ${safeMessage}
     </div>`,
  );

  const text = [
    `Hola, ${record.fullName}`,
    "",
    "Recibimos tu solicitud de orientación en ApuraPet. Nuestro equipo revisará tu consulta y te responderá pronto a este correo.",
    `Código de seguimiento: ${record.trackingCode}`,
    `Motivo: ${record.reason}`,
    `Mensaje: ${record.message}`,
  ].join("\n");

  return sendRawEmail({ to: record.email, subject, html, text });
}

export async function sendDemoOrderConfirmationEmail(
  order: DemoOrderEmailRecord,
): Promise<EmailSendResult> {
  const subject = "[DEMO] Confirmación de pedido de ApuraPet";
  const safeName = escapeHtml(order.customerName || "Cliente");
  const safeOrderNumber = escapeHtml(order.orderNumber);
  const safeDelivery = escapeHtml(order.deliverySummary);
  const safeShippingLabel = escapeHtml(order.shippingLabel);
  const safePaymentSafe = escapeHtml(order.paymentMethodSafeLabel);
  const safeReceipt = escapeHtml(order.receiptLabel);

  const itemsRowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #efe7d8;font-size:14px;">${escapeHtml(item.name)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #efe7d8;font-size:14px;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #efe7d8;font-size:14px;text-align:right;">${escapeHtml(formatSoles(item.lineSubtotal))}</td>
      </tr>`,
    )
    .join("");

  const itemsText = order.items
    .map((item) => `- ${item.name} x${item.quantity}: ${formatSoles(item.lineSubtotal)}`)
    .join("\n");

  const html = wrapEmailLayout(
    subject,
    `<div style="padding:12px 16px;border-radius:12px;background:#fff4d8;border:1px solid #f5cf6e;margin-bottom:18px;font-size:13.5px;line-height:1.5;color:#5a3b00;">
       <strong>Pedido de prueba (DEMO):</strong> El pago es simulado y <strong>no se realizará ningún cobro ni envío real</strong>.
     </div>
     <h1 style="margin:0 0 10px;font-size:22px;color:#0b5c44;">¡Gracias, ${safeName}!</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">
       Registramos tu pedido de demostración <strong>N.º ${safeOrderNumber}</strong>.
     </p>
     <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:16px;">
       <thead>
         <tr style="background:#faf4eb;">
           <th align="left" style="padding:10px 8px;font-size:12px;text-transform:uppercase;color:#415651;">Producto</th>
           <th align="center" style="padding:10px 8px;font-size:12px;text-transform:uppercase;color:#415651;">Cant.</th>
           <th align="right" style="padding:10px 8px;font-size:12px;text-transform:uppercase;color:#415651;">Total</th>
         </tr>
       </thead>
       <tbody>
         ${itemsRowsHtml}
       </tbody>
     </table>
     <div style="padding:12px 14px;border-radius:12px;background:#faf4eb;margin-bottom:16px;font-size:14px;line-height:1.7;">
       <div>Subtotal: <strong>${escapeHtml(formatSoles(order.subtotal))}</strong></div>
       <div>${safeShippingLabel}: <strong>${escapeHtml(formatSoles(order.shippingCost))}</strong></div>
       <div style="font-size:16px;color:#0b5c44;margin-top:4px;">Total de prueba: <strong>${escapeHtml(formatSoles(order.total))}</strong></div>
     </div>
     <p style="margin:0 0 6px;font-size:13.5px;"><strong>Dirección de referencia:</strong> ${safeDelivery}</p>
     <p style="margin:0 0 6px;font-size:13.5px;"><strong>Método registrado:</strong> ${safePaymentSafe}</p>
     <p style="margin:0;font-size:13.5px;"><strong>Comprobante:</strong> ${safeReceipt}</p>`,
  );

  const text = [
    "[DEMO] Confirmación de pedido de ApuraPet",
    "",
    `Hola, ${order.customerName || "Cliente"}.`,
    `Registramos tu pedido de prueba N.º ${order.orderNumber}.`,
    "",
    "AVISO IMPORTANTE: Este es un pedido de demostración con pago simulado. No se realizará ningún cobro ni envío real.",
    "",
    "Productos:",
    itemsText,
    "",
    `Subtotal: ${formatSoles(order.subtotal)}`,
    `${order.shippingLabel}: ${formatSoles(order.shippingCost)}`,
    `Total de prueba: ${formatSoles(order.total)}`,
    `Método: ${order.paymentMethodSafeLabel}`,
    `Comprobante: ${order.receiptLabel}`,
    `Entrega de referencia: ${order.deliverySummary}`,
  ].join("\n");

  return sendRawEmail({ to: order.customerEmail, subject, html, text });
}
