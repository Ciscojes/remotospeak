"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  DollarSign,
  Headphones,
  Mic,
  PauseCircle,
} from "lucide-react";
import { useLocalStore } from "@/hooks/useLocalStore";

export default function HomePage() {
  const { hydrated, attempts, savedPhrases, usage } = useLocalStore();

  const remainingFree = Math.max(
    0,
    usage.diagnosticLimit - usage.diagnosticUsed
  );

  return (
    <div className="space-y-6">
      {/* Hero directo Mobile-First */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-6 text-white shadow-lg">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-indigo-100">
          <DollarSign className="h-3.5 w-3.5 text-emerald-300" />
          <span>Para profesionales LATAM (Inglés B1/B2)</span>
        </div>

        <h1 className="mt-3.5 text-2xl font-black leading-tight tracking-tight">
          Practica entrevistas y reuniones en inglés{" "}
          <span className="text-amber-300">sin que te corten al pensar.</span>
        </h1>

        <p className="mt-2.5 text-xs leading-relaxed text-indigo-100">
          Responde en voz alta a tu ritmo con control manual, recibe tus 3
          errores explicados en español sencillo y escucha cómo sonaría tu
          propia respuesta dicha por un nativo.
        </p>

        <Link
          href="/practice"
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 text-sm font-extrabold text-indigo-700 shadow-md transition hover:bg-indigo-50 active:scale-[0.99]"
        >
          <span>
            {hydrated && usage.plan === "free" && remainingFree > 0
              ? `Hacer diagnóstico gratis (${remainingFree} preguntas)`
              : "Entrar al simulador de voz"}
          </span>
          <ArrowRight className="h-4 w-4 stroke-[2.5px]" />
        </Link>
      </section>

      {/* Cómo funciona en menos de 5 minutos */}
      <section className="space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          Tu primera victoria en menos de 5 minutos
        </h2>

        <div className="space-y-2.5">
          <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                1. Elige tu puesto o pega una vacante real
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Entrevistas para VA, Soporte, Ventas o Tech, además de reuniones
                diarias cuando ya tienes el trabajo.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <PauseCircle className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                2. Habla sin presión (Botón 100% manual)
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Haz pausas para buscar tus palabras. El micrófono jamás te
                interrumpe hasta que tú terminas.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Headphones className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                3. Correcciones en español + Audio nativo
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Mira qué tradujiste literal del español y escucha tu propia idea
                reescrita en inglés natural (1.0x y 0.85x).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Accesos rápidos si ya tiene progreso guardado */}
      {hydrated && (attempts.length > 0 || savedPhrases.length > 0) && (
        <section className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">
                Tu progreso guardado en este dispositivo
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-600">
                {attempts.length} respuestas evaluadas · {savedPhrases.length}{" "}
                frases listas para repasar
              </p>
            </div>
            <Link
              href="/history"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-indigo-700 shadow-sm ring-1 ring-slate-200 hover:bg-indigo-50"
            >
              <BookmarkCheck className="h-4 w-4" />
              <span>Repasar</span>
            </Link>
          </div>
        </section>
      )}

      {/* CTA secundario rápido */}
      <div className="pt-1 text-center">
        <Link
          href="/practice"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
        >
          <Mic className="h-3.5 w-3.5" />
          <span>Ir directo al selector de escenarios</span>
        </Link>
      </div>
    </div>
  );
}
