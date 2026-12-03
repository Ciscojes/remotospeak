import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    // Permite desactivar el checkout de prueba en producción poniendo ALLOW_SANDBOX_CHECKOUT="false"
    // una vez que configures tus links reales de Polar.sh o Lemon Squeezy.
    if (process.env.ALLOW_SANDBOX_CHECKOUT === "false") {
      return NextResponse.json(
        { errorEs: "El modo de prueba Sandbox está desactivado." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const planKind =
      body?.planKind === "pass_7d" ? "pass_7d" : "pro_monthly";

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: true, mode: "local_only" });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        {
          requiresAuth: true,
          errorEs: "Inicia sesión primero para activar el plan en tu cuenta.",
        },
        { status: 401 }
      );
    }

    const { data, error } = await supabase.rpc("activate_mvp_sandbox_plan", {
      p_plan_kind: planKind,
    });

    if (error || !data?.ok) {
      return NextResponse.json(
        {
          errorEs:
            error?.message || "No se pudo activar el plan de prueba en Supabase.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      mode: "supabase_sandbox",
      details: data,
    });
  } catch (error) {
    console.error("[/api/checkout/sandbox] Error:", error);
    return NextResponse.json(
      { errorEs: "Error al procesar el checkout de prueba." },
      { status: 500 }
    );
  }
}
