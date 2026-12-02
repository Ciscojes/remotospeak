"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Crown,
  RotateCcw,
  Shield,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useLocalStore } from "@/hooks/useLocalStore";

export default function ProPlanPage() {
  const {
    hydrated,
    usage,
    activateSimulatedPro,
    resetFreeDiagnostic,
  } = useLocalStore();
  const [waitlistJoined, setWaitlistJoined] = useState(false);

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
              ? "Plan Pro (Simulado Activo)"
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

      {/* Tarjeta Comercial RemotoSpeak Pro (MVP Simulado) */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-6 text-white shadow-lg">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-300">
          <Crown className="h-4 w-4" />
          <span>RemotoSpeak Pro</span>
        </div>

        <div className="mt-4 flex items-baseline gap-1.5">
          <span className="text-3xl font-black">$12 USD</span>
          <span className="text-xs text-indigo-200">/ mes · Cancela cuando quieras</span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-indigo-100">
          Menos de lo que cuesta 1 sola clase particular, para practicar todos
          los días antes de tus entrevistas y reuniones reales en inglés.
        </p>

        <ul className="mt-4 space-y-2.5 text-xs text-white">
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              <strong>15 evaluaciones por voz al día</strong> (hasta 75 por
              semana) con grabador manual sin interrupciones.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              <strong>Vacantes reales ilimitadas:</strong> pega cualquier Job
              Description y entrena las preguntas exactas del puesto.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              <strong>Modo &ldquo;Ya conseguí el trabajo&rdquo;:</strong>{" "}
              entrena tus daily standups, reportes semanales y aclaraciones.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              <strong>Audio nativo normal y lento (0.85x)</strong> + biblioteca
              personal de frases clave.
            </span>
          </li>
        </ul>

        {usage.plan !== "pro_simulated" ? (
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setWaitlistJoined(true);
                activateSimulatedPro();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 text-xs font-extrabold text-indigo-700 shadow-md transition hover:bg-indigo-50"
            >
              <Sparkles className="h-4 w-4" />
              <span>Activar Plan Pro (Simulación MVP sin cobro)</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-2.5">
            <div className="rounded-2xl bg-white/15 p-3 text-center text-xs font-bold text-emerald-200">
              {waitlistJoined
                ? "¡Plan Pro simulado activado! Ya puedes practicar hasta 15 respuestas hoy."
                : "Tienes el Plan Pro simulado activo en este navegador."}
            </div>
            <Link
              href="/practice"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-xs font-extrabold text-indigo-700"
            >
              <span>Volver al simulador</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      {/* Nota de Arquitectura de Costos */}
      <section className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <p className="leading-relaxed">
          <strong className="font-bold text-slate-800">
            Política de Uso Justo (Fair Use):
          </strong>{" "}
          La estructura limita cada grabación a 2 minutos y controla cuotas
          diarias/semanales para proteger los costos de inferencia de voz e IA.
        </p>
      </section>

      {/* Panel de Control rápido para pruebas de desarrollo */}
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-4">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <Wrench className="h-4 w-4 text-slate-500" />
          <span>Controles de prueba local (MVP Dev)</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Usa estos botones mientras pruebas la app en local para alternar entre
          usuario nuevo gratuito y usuario Pro:
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={resetFreeDiagnostic}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset a Gratis (0/3)</span>
          </button>

          <button
            type="button"
            onClick={activateSimulatedPro}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Forzar Plan Pro</span>
          </button>
        </div>
      </section>
    </div>
  );
}
