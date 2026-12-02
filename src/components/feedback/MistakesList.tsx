"use client";

import { AlertCircle, ArrowRight } from "lucide-react";
import { MistakeItem } from "@/types";

export function MistakesList({ mistakes }: { mistakes: MistakeItem[] }) {
  if (!mistakes || mistakes.length === 0) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs font-medium text-emerald-900">
        ¡Excelente! No detectamos errores críticos de gramática o traducción
        literal en esta respuesta.
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 text-amber-500" />
        <h3 className="text-sm font-extrabold text-slate-900">
          Tus {mistakes.length} ajustes clave (en español simple)
        </h3>
      </div>

      <div className="mt-3.5 space-y-3">
        {mistakes.map((item, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5"
          >
            <div className="flex items-start gap-2 text-xs">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-extrabold text-amber-800">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-medium text-rose-700 line-through decoration-rose-400">
                  &ldquo;{item.whatYouSaid}&rdquo;
                </p>
                <p className="text-xs leading-relaxed text-slate-700">
                  {item.explanationInSpanish}
                </p>
                <div className="flex items-start gap-1.5 rounded-xl bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-900 ring-1 ring-emerald-200/80">
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>&ldquo;{item.betterEnglish}&rdquo;</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
