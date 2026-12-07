import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import {
  isValidEmailAddress,
  resolveEmailConfig,
  sendDemoOrderConfirmationEmail,
  sendNewsletterConfirmationEmail,
  sendOrientationAckEmail,
} from "./server/email.ts";
import {
  createOrientationRecord,
  getDemoOrderRecord,
  getOrientationRecord,
  saveDemoOrderRecord,
  subscribeNewsletterRecord,
  unsubscribeNewsletterRecord,
  updateDemoOrderEmailStatus,
  updateNewsletterEmailStatus,
  updateOrientationEmailStatus,
  type DemoOrderItemRecord,
  type NewsletterSource,
} from "./server/store.ts";

const PORT = Number.parseInt(process.env.PORT || "3000", 10) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "256kb" }));

  // ==================== API ROUTES ====================

  app.get("/api/health", (_req, res) => {
    const cfg = resolveEmailConfig();
    res.json({
      ok: true,
      emailConfigured: Boolean(cfg.provider),
      provider: cfg.provider,
    });
  });

  app.post("/api/newsletter/subscribe", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawEmail = body.email;
    const rawSource = typeof body.source === "string" ? body.source : "footer";
    const explicitOptIn = body.explicitOptIn;

    if (explicitOptIn !== true) {
      return res.status(400).json({
        ok: false,
        message: "La suscripción a promociones requiere confirmación explícita.",
      });
    }

    if (!isValidEmailAddress(rawEmail)) {
      return res.status(400).json({
        ok: false,
        message: "Ingresa un correo electrónico válido.",
      });
    }

    const source: NewsletterSource =
      rawSource === "account-settings"
        ? "account-settings"
        : rawSource === "footer"
          ? "footer"
          : "other";

    try {
      const { record, alreadySubscribed } = await subscribeNewsletterRecord(rawEmail.trim(), source);

      if (alreadySubscribed) {
        return res.json({
          ok: true,
          saved: true,
          alreadySubscribed: true,
          emailSent: false,
          message: "Este correo ya está suscrito a nuestras novedades y promociones.",
        });
      }

      const emailResult = await sendNewsletterConfirmationEmail(record.email);
      await updateNewsletterEmailStatus(
        record.email,
        emailResult.sent,
        emailResult.sent ? undefined : emailResult.technicalError,
      );

      if (!emailResult.sent) {
        console.warn(
          `[API /api/newsletter/subscribe] Welcome email failed for ${record.email}: ${emailResult.technicalError}`,
        );
      }

      return res.json({
        ok: true,
        saved: true,
        alreadySubscribed: false,
        emailSent: emailResult.sent,
        message: "¡Gracias por suscribirte!",
      });
    } catch (err) {
      console.error("[API /api/newsletter/subscribe] Error:", err);
      return res.status(500).json({
        ok: false,
        saved: false,
        message: "No pudimos completar tu suscripción. Intenta nuevamente.",
      });
    }
  });

  app.post("/api/newsletter/unsubscribe", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (!isValidEmailAddress(body.email)) {
      return res.status(400).json({ ok: false, message: "Correo electrónico inválido." });
    }
    try {
      await unsubscribeNewsletterRecord(body.email.trim());
      return res.json({ ok: true });
    } catch (err) {
      console.error("[API /api/newsletter/unsubscribe] Error:", err);
      return res.status(500).json({ ok: false, message: "No pudimos actualizar tu preferencia." });
    }
  });

  app.post("/api/orientation", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = typeof body.fullName === "string" ? body.fullName.trim().slice(0, 120) : "";
    const email = typeof body.email === "string" ? body.email.trim().slice(0, 180) : "";
    const phone =
      typeof body.phone === "string" && body.phone.trim().length > 0
        ? body.phone.trim().slice(0, 30)
        : null;
    const reason =
      typeof body.reason === "string" && body.reason.trim().length > 0
        ? body.reason.trim().slice(0, 140)
        : "Orientación veterinaria ApuraPet";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 800) : "";
    const source = typeof body.source === "string" ? body.source.trim().slice(0, 80) : "ayuda";
    const acceptedPrivacyPolicy = body.acceptedPrivacyPolicy === true;

    if (fullName.length < 2) {
      return res.status(400).json({
        ok: false,
        saved: false,
        message: "Ingresa tu nombre completo (mínimo 2 caracteres).",
      });
    }
    if (!isValidEmailAddress(email)) {
      return res.status(400).json({
        ok: false,
        saved: false,
        message: "Ingresa un correo electrónico válido.",
      });
    }
    if (!message) {
      return res.status(400).json({
        ok: false,
        saved: false,
        message: "Escribe tu consulta para que podamos orientarte.",
      });
    }
    if (!acceptedPrivacyPolicy) {
      return res.status(400).json({
        ok: false,
        saved: false,
        message: "Debes aceptar la Política de privacidad para continuar.",
      });
    }

    try {
      // Save orientation request BEFORE attempting email send
      const record = await createOrientationRecord({
        fullName,
        email,
        phone,
        reason,
        message,
        source,
        acceptedPrivacyPolicy,
      });

      const emailResult = await sendOrientationAckEmail(record);
      await updateOrientationEmailStatus(
        record.trackingCode,
        emailResult.sent,
        emailResult.sent ? undefined : emailResult.technicalError,
      );

      return res.status(201).json({
        ok: true,
        saved: true,
        trackingCode: record.trackingCode,
        emailSent: emailResult.sent,
        warning: emailResult.sent
          ? undefined
          : "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
      });
    } catch (err) {
      console.error("[API /api/orientation] Error:", err);
      return res.status(500).json({
        ok: false,
        saved: false,
        message: "No pudimos registrar tu consulta en este momento. Intenta nuevamente.",
      });
    }
  });

  app.post("/api/orientation/:trackingCode/retry-email", async (req, res) => {
    const trackingCode = String(req.params.trackingCode || "").trim().toUpperCase();
    if (!/^AP-ORI-[A-Z0-9]+$/.test(trackingCode)) {
      return res.status(400).json({ ok: false, message: "Código de seguimiento inválido." });
    }
    try {
      const record = await getOrientationRecord(trackingCode);
      if (!record) {
        return res.status(404).json({ ok: false, message: "No encontramos esa consulta registrada." });
      }
      const emailResult = await sendOrientationAckEmail(record);
      await updateOrientationEmailStatus(
        record.trackingCode,
        emailResult.sent,
        emailResult.sent ? undefined : emailResult.technicalError,
      );
      return res.json({
        ok: true,
        saved: true,
        trackingCode: record.trackingCode,
        emailSent: emailResult.sent,
        warning: emailResult.sent
          ? undefined
          : "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
      });
    } catch (err) {
      console.error("[API /api/orientation/retry-email] Error:", err);
      return res.status(500).json({
        ok: false,
        saved: true,
        emailSent: false,
        warning: "Tu consulta quedó registrada. No pudimos enviarte el correo de confirmación",
      });
    }
  });

  app.post("/api/orders", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const orderNumber =
      typeof body.orderNumber === "string" ? body.orderNumber.trim().toUpperCase().slice(0, 32) : "";
    const deliveryRaw =
      body.delivery && typeof body.delivery === "object"
        ? (body.delivery as Record<string, unknown>)
        : null;
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!/^AP-[0-9A-Z]+$/.test(orderNumber)) {
      return res.status(400).json({ ok: false, saved: false, message: "Número de pedido inválido." });
    }
    if (!deliveryRaw || !isValidEmailAddress(deliveryRaw.correo)) {
      return res.status(400).json({
        ok: false,
        saved: false,
        message: "Ingresa un correo electrónico válido para el pedido de prueba.",
      });
    }
    if (rawItems.length === 0) {
      return res.status(400).json({
        ok: false,
        saved: false,
        message: "Tu pedido debe contener al menos un producto.",
      });
    }

    const items: DemoOrderItemRecord[] = rawItems.slice(0, 30).map((raw) => {
      const it = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
      const qty = Math.max(1, Math.min(99, Math.floor(Number(it.quantity) || 1)));
      const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
      const lineSubtotal = Number(it.lineSubtotal) >= 0 ? Number(it.lineSubtotal) : unitPrice * qty;
      return {
        productId: String(it.productId ?? "").slice(0, 80),
        name: String(it.name ?? "Producto ApuraPet").slice(0, 140),
        unitPrice,
        quantity: qty,
        lineSubtotal,
      };
    });

    const nombre = String(deliveryRaw.nombre ?? "").trim().slice(0, 80);
    const apellidos = String(deliveryRaw.apellidos ?? "").trim().slice(0, 80);
    const customerName = `${nombre} ${apellidos}`.trim() || "Cliente";
    const direccion = String(deliveryRaw.direccion ?? "").trim().slice(0, 180);
    const distrito = String(deliveryRaw.distrito ?? "").trim().slice(0, 60);
    const departamento = String(deliveryRaw.departamento ?? "").trim().slice(0, 60);
    const deliverySummary = [direccion, distrito, departamento].filter(Boolean).join(", ");

    const paymentMethod = body.paymentMethod === "yape" ? "yape" : "tarjeta";
    // Strictly exclude any card numbers, last4, holder names, expiry, or CVV
    const paymentMethodSafeLabel =
      paymentMethod === "yape"
        ? "Yape (pago de prueba simulado)"
        : "Tarjeta (pago de prueba simulado)";

    const shippingObj =
      body.shipping && typeof body.shipping === "object"
        ? (body.shipping as Record<string, unknown>)
        : {};

    const subtotal = Math.max(0, Number(body.subtotal) || 0);
    const shippingCost = Math.max(0, Number(shippingObj.cost) || 0);
    const total = Math.max(0, Number(body.total) || subtotal + shippingCost);
    const shippingLabel = String(shippingObj.label ?? "Envío estándar").slice(0, 80);
    const shippingEta = String(shippingObj.eta ?? "2 a 4 días hábiles").slice(0, 80);
    const receiptLabel = body.receiptType === "factura" ? "Factura" : "Boleta";

    try {
      const { record, created } = await saveDemoOrderRecord({
        orderNumber,
        customerName,
        customerEmail: deliveryRaw.correo.trim(),
        deliverySummary,
        shippingLabel,
        shippingEta,
        shippingCost,
        subtotal,
        total,
        paymentMethod,
        paymentMethodSafeLabel,
        receiptLabel,
        items,
      });

      if (!created && record.emailSent) {
        return res.json({
          ok: true,
          saved: true,
          orderNumber: record.orderNumber,
          emailSent: true,
        });
      }

      const emailResult = await sendDemoOrderConfirmationEmail(record);
      await updateDemoOrderEmailStatus(
        record.orderNumber,
        emailResult.sent,
        emailResult.sent ? undefined : emailResult.technicalError,
      );

      return res.status(created ? 201 : 200).json({
        ok: true,
        saved: true,
        orderNumber: record.orderNumber,
        emailSent: emailResult.sent,
        warning: emailResult.sent
          ? undefined
          : "Tu pedido de prueba quedó registrado, pero no pudimos enviarte el correo de confirmación.",
      });
    } catch (err) {
      console.error("[API /api/orders] Error:", err);
      return res.status(500).json({
        ok: false,
        saved: false,
        message: "No pudimos registrar el pedido de prueba.",
      });
    }
  });

  app.post("/api/orders/:orderNumber/retry-email", async (req, res) => {
    const orderNumber = String(req.params.orderNumber || "").trim().toUpperCase();
    if (!/^AP-[0-9A-Z]+$/.test(orderNumber)) {
      return res.status(400).json({ ok: false, message: "Número de pedido inválido." });
    }
    try {
      const record = await getDemoOrderRecord(orderNumber);
      if (!record) {
        return res.status(404).json({ ok: false, message: "No encontramos ese pedido registrado." });
      }
      const emailResult = await sendDemoOrderConfirmationEmail(record);
      await updateDemoOrderEmailStatus(
        record.orderNumber,
        emailResult.sent,
        emailResult.sent ? undefined : emailResult.technicalError,
      );
      return res.json({
        ok: true,
        saved: true,
        orderNumber: record.orderNumber,
        emailSent: emailResult.sent,
        warning: emailResult.sent
          ? undefined
          : "Tu pedido de prueba quedó registrado, pero no pudimos enviarte el correo de confirmación.",
      });
    } catch (err) {
      console.error("[API /api/orders/retry-email] Error:", err);
      return res.status(500).json({
        ok: false,
        saved: true,
        emailSent: false,
        warning:
          "Tu pedido de prueba quedó registrado, pero no pudimos enviarte el correo de confirmación.",
      });
    }
  });

  // ==================== FRONTEND SERVING ====================

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    const cfg = resolveEmailConfig();
    console.log(
      `[ApuraPet Server] Listening on http://0.0.0.0:${PORT} (${IS_PROD ? "production" : "development"}) · Email provider: ${cfg.provider ?? "not configured"}`,
    );
  });
}

startServer().catch((err) => {
  console.error("[ApuraPet Server] Fatal startup error:", err);
  process.exit(1);
});
