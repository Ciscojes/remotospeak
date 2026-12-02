"use client";

import Link from "next/link";
import { Check, Crown, Sparkles } from "lucide-react";

interface ProUpgradeModalProps {
  reason?: "diagnostic_completed" | "daily_limit_reached" | "weekly_limit_reached";
  onActivateDemoPro: () => void;
}

export function ProUpgradeModal({
  reason = "diagnostic_completed",
  onActivateDemoPro,
}: ProUpgradeModalProps) {
  return (
    <div className="rounded-3xl border-2 border-indigo-600/25 bg-white p-6 shadow-lg">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
        <Crown className="h-4 w-4 text-indigo-600" />
        <span>RemotoSpeak Pro</span>
      </div>

      <h3 className="mt-3 text-lg font-extrabold text-slate-900">
        {reason === "diagnostic_completed"
          ? "¡Completaste tu diagnóstico gratuito de 3 preguntas!"
          : "Alcanzaste tu límite de uso justo por hoy"}
      </h3>

      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
        {reason === "diagnostic_completed"
          ? "Ya viste cómo suenan tus propias ideas en inglés nativo. Desbloquea práctica continua para llegar con total seguridad a tus entrevistas y dailies en dólares."
          : "Para mantener costos accesibles y respuestas rápidas de voz con IA, tu cuota diaria se renueva mañana."}
      </p>

      <ul className="mt-4 space-y-2 text-xs text-slate-700">
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Hasta 15 simulaciones por voz al día (75 por semana)</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Preguntas ilimitadas pegando tus vacantes reales</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Modo &ldquo;Ya conseguí el trabajo&rdquo; (Standups y 1-on-1s)</span>
        </li>
      </ul>

      <div className="mt-5 space-y-2.5">
        <Link
          href="/pro"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3.5 text-xs font-bold text-white shadow-md transition hover:bg-indigo-700"
        >
          <Crown className="h-4 w-4" />
          <span>Ver Pase 7 días ($5 USD) o Plan Pro ($12 USD)</span>
        </Link>

        <button
          type="button"
          onClick={onActivateDemoPro}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
          <span>Simular desbloqueo Pro (Modo prueba MVP)</span>
        </button>
      </div>
    </div>
  );
}
