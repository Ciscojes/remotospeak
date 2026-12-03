import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getSupabaseServiceAdmin() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceKey) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function verifyLemonSqueezySignature(
  rawBody: string,
  signatureHeader: string,
  secret: string
): boolean {
  const hmac = crypto.createHmac("sha256", secret);
  const digest = Buffer.from(hmac.update(rawBody).digest("hex"), "utf8");
  const signature = Buffer.from(signatureHeader, "utf8");
  if (digest.length !== signature.length) return false;
  return crypto.timingSafeEqual(digest, signature);
}

function verifyStandardWebhookSignature(
  rawBody: string,
  webhookId: string,
  webhookTimestamp: string,
  signatureHeader: string,
  secret: string
): boolean {
  // Polar.sh utiliza el estándar Standard Webhooks (v1,<base64_hmac>)
  const cleanSecret = secret.startsWith("whsec_")
    ? Buffer.from(secret.slice(6), "base64")
    : Buffer.from(secret, "utf8");
  const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expectedBase64 = crypto
    .createHmac("sha256", cleanSecret)
    .update(signedPayload)
    .digest("base64");

  const candidates = signatureHeader.split(" ");
  for (const part of candidates) {
    const [, sigValue] = part.split(",");
    if (!sigValue) continue;
    const a = Buffer.from(expectedBase64, "utf8");
    const b = Buffer.from(sigValue, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const webhookSecret = (process.env.PAYMENT_WEBHOOK_SECRET || "").trim();
    if (!webhookSecret) {
      return NextResponse.json(
        { error: "PAYMENT_WEBHOOK_SECRET is not configured on server" },
        { status: 503 }
      );
    }

    const admin = getSupabaseServiceAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is not configured on server" },
        { status: 503 }
      );
    }

    const rawBody = await req.text();

    // 1. Validar autenticidad criptográfica (Lemon Squeezy X-Signature o Polar Standard Webhooks)
    const lsSignature = req.headers.get("x-signature");
    const polarSig = req.headers.get("webhook-signature");
    const polarId = req.headers.get("webhook-id") || "";
    const polarTs = req.headers.get("webhook-timestamp") || "";

    let provider: "lemonsqueezy" | "polar" | null = null;

    if (lsSignature) {
      if (!verifyLemonSqueezySignature(rawBody, lsSignature, webhookSecret)) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
      provider = "lemonsqueezy";
    } else if (polarSig && polarId && polarTs) {
      if (
        !verifyStandardWebhookSignature(
          rawBody,
          polarId,
          polarTs,
          polarSig,
          webhookSecret
        )
      ) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
      provider = "polar";
    } else {
      return NextResponse.json(
        { error: "Missing webhook signature headers" },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);

    // 2. Normalizar evento entre Polar.sh y Lemon Squeezy
    let eventName = "";
    let userId: string | undefined;
    let customerEmail: string | undefined;
    let planKind: string | undefined;
    let externalCustomerId: string | undefined;

    if (provider === "lemonsqueezy") {
      eventName = String(payload?.meta?.event_name || "");
      userId = payload?.meta?.custom_data?.user_id;
      planKind = payload?.meta?.custom_data?.plan_kind;
      customerEmail = payload?.data?.attributes?.user_email;
      externalCustomerId = String(payload?.data?.attributes?.customer_id || "");
    } else {
      eventName = String(payload?.type || "");
      const data = payload?.data || {};
      userId = data?.metadata?.user_id;
      planKind = data?.metadata?.plan_kind;
      customerEmail = data?.customer?.email || data?.user?.email;
      externalCustomerId = String(data?.customer_id || data?.customer?.id || "");
    }

    // Buscar usuario por ID directo o respaldo por email verificado
    let targetUserId = userId;
    if (!targetUserId && customerEmail) {
      const { data: matchedProfile } = await admin
        .from("profiles")
        .select("id")
        .eq("email", customerEmail)
        .maybeSingle();
      targetUserId = matchedProfile?.id;
    }

    if (!targetUserId) {
      return NextResponse.json({
        received: true,
        skipped: "No matching profile found for webhook event",
      });
    }

    // 3. Activar o revocar plan Pro en Supabase
    const activateEvents = new Set([
      "order.paid",
      "subscription.active",
      "subscription.updated",
      "order_created",
      "subscription_created",
      "subscription_payment_success",
    ]);

    const revokeEvents = new Set([
      "subscription.revoked",
      "subscription.canceled",
      "subscription_expired",
      "order.refunded",
    ]);

    if (activateEvents.has(eventName)) {
      const isOneTimePolarPurchase =
        provider === "polar" &&
        eventName === "order.paid" &&
        !payload?.data?.subscription_id;
      const is7DayPass = planKind === "pass_7d" || isOneTimePolarPurchase;
      const expiresAt = is7DayPass
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        : null;

      await admin
        .from("profiles")
        .update({
          plan: "pro",
          pro_expires_at: expiresAt,
          payment_provider: provider,
          external_customer_id: externalCustomerId || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", targetUserId);

      return NextResponse.json({ received: true, updatedPlan: "pro" });
    }

    if (revokeEvents.has(eventName)) {
      await admin
        .from("profiles")
        .update({
          plan: "free",
          pro_expires_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", targetUserId);

      return NextResponse.json({ received: true, updatedPlan: "free" });
    }

    return NextResponse.json({ received: true, ignoredEvent: eventName });
  } catch (error) {
    console.error("[/api/webhooks/payments] Error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
