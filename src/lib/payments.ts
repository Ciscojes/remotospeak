export interface CheckoutLinksConfig {
  pass7DaysUrl: string;
  proMonthlyUrl: string;
  hasLiveCheckout: boolean;
}

export function getCheckoutLinksConfig(): CheckoutLinksConfig {
  const pass7DaysUrl = (
    process.env.NEXT_PUBLIC_CHECKOUT_PASS_7D_URL || ""
  ).trim();
  const proMonthlyUrl = (
    process.env.NEXT_PUBLIC_CHECKOUT_PRO_MONTHLY_URL || ""
  ).trim();

  return {
    pass7DaysUrl,
    proMonthlyUrl,
    hasLiveCheckout:
      pass7DaysUrl.startsWith("https://") ||
      proMonthlyUrl.startsWith("https://"),
  };
}

/**
 * Construye una URL de pago para Polar.sh o Lemon Squeezy adjuntando email y user_id
 * para que el webhook (/api/webhooks/payments) identifique exactamente al usuario en Supabase.
 */
export function buildPersonalizedCheckoutUrl(
  baseUrl: string,
  params: { userId?: string | null; email?: string | null; planKind: "pass_7d" | "pro_monthly" }
): string {
  if (!baseUrl || !baseUrl.startsWith("https://")) return "";

  try {
    const url = new URL(baseUrl);
    const isLemonSqueezy = url.hostname.includes("lemonsqueezy.com");

    if (isLemonSqueezy) {
      if (params.email) {
        url.searchParams.set("checkout[email]", params.email);
      }
      if (params.userId) {
        url.searchParams.set("checkout[custom][user_id]", params.userId);
      }
      url.searchParams.set("checkout[custom][plan_kind]", params.planKind);
    } else {
      // Polar.sh checkout links
      if (params.email) {
        url.searchParams.set("customer_email", params.email);
      }
      if (params.userId) {
        url.searchParams.set("metadata[user_id]", params.userId);
      }
      url.searchParams.set("metadata[plan_kind]", params.planKind);
    }

    return url.toString();
  } catch {
    return baseUrl;
  }
}
