"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useLocalStore } from "@/hooks/useLocalStore";

export function UsageBadge() {
  const { hydrated, usage } = useLocalStore();

  if (!hydrated) {
    return (
      <div className="h-7 w-28 animate-pulse rounded-full bg-slate-200/80" />
    );
  }

  if (usage.plan === "pro_simulated") {
    const leftToday = Math.max(0, usage.dailyLimit - usage.dailyUsed);
    return (
      <Link
        href="/pro"
        className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 transition hover:bg-indigo-100"
      >
        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
        <span>Pro · {leftToday} hoy</span>
      </Link>
    );
  }

  const remaining = Math.max(0, usage.diagnosticLimit - usage.diagnosticUsed);

  return (
    <Link
      href="/pro"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition ${
        remaining > 0
          ? "bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100"
          : "bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          remaining > 0 ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />
      <span>
        {remaining > 0
          ? `Diagnóstico: ${remaining}/${usage.diagnosticLimit} gratis`
          : "Diagnóstico completado · Ver Pro"}
      </span>
    </Link>
  );
}
