"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  History,
  Mic,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { useLocalStore } from "@/hooks/useLocalStore";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";

export default function HistoryPage() {
  const { hydrated, attempts, savedPhrases, removePhrase } = useLocalStore();
  const { isPlaying, activeKey, playEnglishText } = useAudioPlayer();

  const [tab, setTab] = useState<"phrases" | "attempts">("phrases");
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(
    null
  );

  if (!hydrated) {
    return (
      <div className="space-y-3 py-4">
        <div className="h-10 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="h-32 animate-pulse rounded-3xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-extrabold text-slate-900">
          Tu Cheat Sheet antes de una llamada
        </h1>
        <p className="mt-0.5 text-xs text-slate-600">
          Repasa tus frases clave en voz alta 5 minutos antes de tu entrevista o
          daily standup.
        </p>
      </div>

      {/* Selector de pestaña */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
        <button
          type="button"
          onClick={() => setTab("phrases")}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
            tab === "phrases"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Bookmark className="h-4 w-4" />
          <span>Frases ({savedPhrases.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("attempts")}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
            tab === "attempts"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <History className="h-4 w-4" />
          <span>Prácticas ({attempts.length})</span>
        </button>
      </div>

      {/* PESTAÑA 1: Frases Guardadas */}
      {tab === "phrases" && (
        <div className="space-y-3">
          {savedPhrases.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
              <Bookmark className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-2 text-sm font-bold text-slate-900">
                Aún no tienes frases guardadas
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Al terminar una respuesta en el simulador, toca{" "}
                <strong>&ldquo;+ Guardar&rdquo;</strong> en las expresiones
                nativas que quieras memorizar.
              </p>
              <Link
                href="/practice"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Ir a practicar ahora</span>
              </Link>
            </div>
          ) : (
            savedPhrases.map((phrase) => {
              const normalKey = `saved-norm-${phrase.id}`;
              const slowKey = `saved-slow-${phrase.id}`;
              return (
                <div
                  key={phrase.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      {phrase.contextTag}
                    </span>
                    <button
                      type="button"
                      aria-label="Eliminar frase"
                      onClick={() => removePhrase(phrase.id)}
                      className="text-slate-400 transition hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-2 text-sm font-bold leading-snug text-slate-900">
                    &ldquo;{phrase.english}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {phrase.spanishMeaning}
                  </p>

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        playEnglishText(phrase.english, {
                          speed: "normal",
                          key: normalKey,
                        })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      {isPlaying && activeKey === normalKey ? (
                        <Square className="h-3 w-3 fill-current" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                      <span>Escuchar (1.0x)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        playEnglishText(phrase.english, {
                          speed: "slow",
                          key: slowKey,
                        })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Lento (0.85x)</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* PESTAÑA 2: Historial de Prácticas */}
      {tab === "attempts" && (
        <div className="space-y-3">
          {attempts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
              <History className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-2 text-sm font-bold text-slate-900">
                Todavía no hay simulaciones registradas
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Completa tu primera pregunta para ver aquí tu historial y
                evolución.
              </p>
              <Link
                href="/practice"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Empezar primera práctica</span>
              </Link>
            </div>
          ) : (
            attempts.map((att) => {
              const isExpanded = expandedAttemptId === att.id;
              const formattedDate = new Date(att.createdAt).toLocaleDateString(
                "es-MX",
                {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              );
              const audioKey = `hist-${att.id}`;

              return (
                <div
                  key={att.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedAttemptId(isExpanded ? null : att.id)
                    }
                    className="flex w-full items-start justify-between gap-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-indigo-600">
                          {att.scenarioTitle}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          · {formattedDate}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs font-bold text-slate-900">
                        &ldquo;{att.question.englishPrompt}&rdquo;
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-xl bg-slate-900 px-2.5 py-1 text-xs font-black text-white">
                        {att.evaluation.overallScore}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="mt-3.5 space-y-3 border-t border-slate-100 pt-3 text-xs">
                      <div>
                        <span className="font-bold text-slate-500">
                          Lo que dijiste:
                        </span>
                        <p className="mt-0.5 italic text-slate-700">
                          &ldquo;{att.evaluation.transcript}&rdquo;
                        </p>
                      </div>

                      {att.evaluation.topMistakes.length > 0 && (
                        <div>
                          <span className="font-bold text-slate-500">
                            Correcciones principales:
                          </span>
                          <ul className="mt-1 space-y-1.5">
                            {att.evaluation.topMistakes.map((m, i) => (
                              <li
                                key={i}
                                className="rounded-xl bg-slate-50 p-2 text-slate-700"
                              >
                                <span className="font-semibold text-emerald-700">
                                  Mejor:{" "}
                                </span>
                                &ldquo;{m.betterEnglish}&rdquo; —{" "}
                                {m.explanationInSpanish}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="rounded-xl bg-indigo-50/70 p-3">
                        <span className="block text-[11px] font-bold text-indigo-800">
                          Versión nativa recomendada:
                        </span>
                        <p className="mt-1 font-semibold text-slate-900">
                          &ldquo;{att.evaluation.improvedResponse}&rdquo;
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            playEnglishText(att.evaluation.improvedResponse, {
                              key: audioKey,
                            })
                          }
                          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>
                            {isPlaying && activeKey === audioKey
                              ? "Detener audio"
                              : "Escuchar respuesta nativa"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
