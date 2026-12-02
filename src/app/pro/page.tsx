"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Crown,
  ExternalLink,
  RotateCcw,
  Shield,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import { useLocalStore } from "@/hooks/useLocalStore";
import {
  buildPersonalizedCheckoutUrl,
  getCheckoutLinksConfig,
} from "@/lib/payments";

export default function ProPlanPage() {
  const {
    hydrated,
    user,
    usage,
    activateSimulatedPro,
    resetFreeDiagnostic,
  } = useLocalStore();
  const [simulatedNotice, setSimulatedNotice] = useState<string | null>(null);

  const checkoutConfig = getCheckoutLinksConfig();

  const pass7dLink = buildPersonalizedCheckoutUrl(checkoutConfig.pass7DaysUrl, {
    userId: user?.id,
    email: user?.email,
    planKind: "pass_7d",
  });

  const proMonthlyLink = buildPersonalizedCheckoutUrl(
    checkoutConfig.proMonthlyUrl,
    {
      userId: user?.id,
      email: user?.email,
      planKind: "pro_monthly",
    }
  );

  if (!hydrated) {
    return (
      <div className="space-y-4 py-4">
        <div className="h-40 animate-pulse rounded-3xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Estado actual de cuenta */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Tu estado de uso actual
        </span>
        <div className="mt-1.5 flex items-center justify-between">
          <h1 className="text-base font-extrabold text-slate-900">
            {usage.plan === "pro_simulated"
              ? "Plan RemotoSpeak Pro Activo"
              : "Plan Inicial · Diagnóstico Gratis"}
          </h1>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              usage.plan === "pro_simulated"
                ? "bg-indigo-100 text-indigo-800"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {usage.plan === "pro_simulated" ? "PRO" : "FREE"}
          </span>
        </div>

        {usage.plan === "free" ? (
          <p className="mt-2 text-xs text-slate-600">
            Has utilizado{" "}
            <strong className="font-bold text-slate-900">
              {usage.diagnosticUsed} de {usage.diagnosticLimit}
            </strong>{" "}
            preguntas de tu diagnóstico gratuito.
          </p>
        ) : (
          <p className="mt-2 text-xs text-slate-600">
            Uso justo hoy:{" "}
            <strong className="font-bold text-slate-900">
              {usage.dailyUsed}/{usage.dailyLimit}
            </strong>{" "}
            respuestas · Esta semana:{" "}
            <strong className="font-bold text-slate-900">
              {usage.weeklyUsed}/{usage.weeklyLimit}
            </strong>
            .
          </p>
        )}
      </section>

      {/* OFERTA 1: Pase Intensivo 7 días ($5 USD pago único) */}
      <section className="rounded-3xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-50/70 to-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
            <Zap className="h-3.5 w-3.5 text-emerald-600" />
            <span>¿Entrevista esta semana?</span>
          </span>
          <span className="text-[11px] font-bold text-slate-500">
            Pago único · Sin suscripción
          </span>
        </div>

        <h2 className="mt-2.5 text-lg font-black text-slate-900">
          Pase Intensivo de Entrevista (7 días)
        </h2>

        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-black text-slate-900">$5 USD</span>
          <span className="text-xs font-medium text-slate-500">
            por 7 días completos
          </span>
        </div>

        <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Hasta 15 simulaciones por voz al día con IA real</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Pega la vacante exacta de tu entrevista</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Vence solo a los 7 días, cero cobros recurrentes</span>
          </li>
        </ul>

        <div className="mt-4">
          {pass7dLink ? (
            <a
              href={user ? pass7dLink : "/login"}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <span>
                {user
                  ? "Desbloquear Pase de 7 días ($5 USD)"
                  : "Inicia sesión para comprar tu Pase ($5 USD)"}
              </span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                activateSimulatedPro();
                setSimulatedNotice(
                  "Pase de 7 días simulado (agrega NEXT_PUBLIC_CHECKOUT_PASS_7D_URL de Polar.sh o Lemon Squeezy en Vercel para cobro real)."
                );
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Zap className="h-4 w-4" />
              <span>Probar Pase Intensivo 7 días ($5 USD)</span>
            </button>
          )}
        </div>
      </section>

      {/* OFERTA 2: Suscripción Mensual RemotoSpeak Pro ($12 USD / mes) */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-6 text-white shadow-lg">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-300">
          <Crown className="h-4 w-4" />
          <span>Más popular · Carrera Remota</span>
        </div>

        <h2 className="mt-3 text-lg font-black">RemotoSpeak Pro Mensual</h2>

        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-3xl font-black">$12 USD</span>
          <span className="text-xs text-indigo-200">
            / mes · Cancela en 1 clic
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-indigo-100">
          Menos que 1 sola clase particular. Entrena tanto para conseguir el
          puesto como para brillar en tus daily standups y 1-on-1s en inglés.
        </p>

        <ul className="mt-4 space-y-2 text-xs text-white">
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              <strong>75 evaluaciones por voz a la semana</strong> con grabador
              manual paciente.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              <strong>Modo &ldquo;Ya conseguí el trabajo&rdquo;:</strong>{" "}
              entrena reuniones diarias, aclaraciones y reportes ejecutivos.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              <strong>Comparador A/B + Shadowing ilimitado</strong> + biblioteca
              de frases sincronizada en la nube.
            </span>
          </li>
        </ul>

        <div className="mt-6">
          {proMonthlyLink ? (
            <a
              href={user ? proMonthlyLink : "/login"}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 text-xs font-extrabold text-indigo-700 shadow-md transition hover:bg-indigo-50"
            >
              <span>
                {user
                  ? "Suscribirme a RemotoSpeak Pro ($12 USD/mes)"
                  : "Inicia sesión para suscribirte ($12 USD/mes)"}
              </span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                activateSimulatedPro();
                setSimulatedNotice(
                  "Plan Pro mensual simulado (configura NEXT_PUBLIC_CHECKOUT_PRO_MONTHLY_URL de Polar.sh o Lemon Squeezy para cobro en vivo)."
                );
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 text-xs font-extrabold text-indigo-700 shadow-md transition hover:bg-indigo-50"
            >
              <Sparkles className="h-4 w-4" />
              <span>Suscribirme a Plan Pro ($12 USD / mes)</span>
            </button>
          )}
        </div>

        {simulatedNotice && (
          <div className="mt-3 rounded-2xl bg-white/15 p-3 text-xs font-semibold text-emerald-200">
            <p>{simulatedNotice}</p>
            <Link
              href="/practice"
              className="mt-2 inline-flex items-center gap-1 text-white underline"
            >
              <span>Ir a practicar ahora</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </section>

      {/* Nota de Pagos Seguros + Uso Justo */}
      <section className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <p className="leading-relaxed">
          <strong className="font-bold text-slate-800">
            Pagos internacionales seguros (Polar.sh / Lemon Squeezy):
          </strong>{" "}
          Acepta tarjetas de débito y crédito de Latinoamérica. Al completarse
          el pago, nuestro webhook verificado actualiza tu cuenta en segundos.
        </p>
      </section>

      {/* Controles locales solo cuando no hay usuario en nube */}
      {!user && (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Wrench className="h-4 w-4 text-slate-500" />
            <span>Modo Invitado Local (Pruebas)</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={resetFreeDiagnostic}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Gratis (0/3)</span>
            </button>

            <button
              type="button"
              onClick={activateSimulatedPro}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Simular Pro Local</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
