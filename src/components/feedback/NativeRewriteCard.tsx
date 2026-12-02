"use client";

import { Bookmark, BookmarkCheck, Loader2, Square, Volume2 } from "lucide-react";
import { EvaluationResult } from "@/types";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { useLocalStore } from "@/hooks/useLocalStore";
import { ShadowingPracticeCard } from "./ShadowingPracticeCard";

interface NativeRewriteCardProps {
  evaluation: EvaluationResult;
  contextTag: string;
}

export function NativeRewriteCard({
  evaluation,
  contextTag,
}: NativeRewriteCardProps) {
  const { isPlaying, isLoadingAudio, activeKey, playEnglishText } =
    useAudioPlayer();
  const { toggleSavePhrase, isPhraseSaved } = useLocalStore();

  const normalKey = `rewrite-normal-${evaluation.improvedResponse.slice(0, 20)}`;
  const slowKey = `rewrite-slow-${evaluation.improvedResponse.slice(0, 20)}`;

  const fullSaved = isPhraseSaved(evaluation.improvedResponse);

  return (
    <div className="rounded-3xl border-2 border-indigo-600/20 bg-gradient-to-b from-indigo-50/80 to-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
          Así sonaría un nativo con tu misma idea
        </span>
        <button
          type="button"
          onClick={() =>
            toggleSavePhrase({
              english: evaluation.improvedResponse,
              spanishMeaning: evaluation.improvedResponseNoteEs,
              contextTag,
            })
          }
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
            fullSaved
              ? "bg-emerald-100 text-emerald-800"
              : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          }`}
        >
          {fullSaved ? (
            <>
              <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Guardada</span>
            </>
          ) : (
            <>
              <Bookmark className="h-3.5 w-3.5" />
              <span>Guardar respuesta</span>
            </>
          )}
        </button>
      </div>

      <p className="mt-3.5 text-sm font-semibold leading-relaxed text-slate-900">
        &ldquo;{evaluation.improvedResponse}&rdquo;
      </p>

      <p className="mt-2 text-xs leading-relaxed text-slate-600">
        {evaluation.improvedResponseNoteEs}
      </p>

      {/* Botones de Audio Nativo (Velocidad Normal 1.0x y Lenta 0.85x para Shadowing) */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() =>
            playEnglishText(evaluation.improvedResponse, {
              speed: "normal",
              key: normalKey,
            })
          }
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
        >
          {isLoadingAudio && activeKey === normalKey ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying && activeKey === normalKey ? (
            <Square className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
          <span>
            {isPlaying && activeKey === normalKey
              ? "Detener audio"
              : "Escuchar (1.0x)"}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            playEnglishText(evaluation.improvedResponse, {
              speed: "slow",
              key: slowKey,
            })
          }
          className="flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-3 py-3 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50"
        >
          {isLoadingAudio && activeKey === slowKey ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying && activeKey === slowKey ? (
            <Square className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
          <span>
            {isPlaying && activeKey === slowKey
              ? "Detener"
              : "Lento para imitar (0.85x)"}
          </span>
        </button>
      </div>

      {/* Estudio interactivo de Shadowing (leer en voz alta y comparar con nativo) */}
      <ShadowingPracticeCard
        nativeText={evaluation.improvedResponse}
        isNativePlaying={isPlaying && activeKey === normalKey}
        onPlayNative={() =>
          playEnglishText(evaluation.improvedResponse, {
            speed: "normal",
            key: normalKey,
          })
        }
      />

      {/* Frases Clave Reutilizables para guardar en 1 toque */}
      {evaluation.keyPhrases && evaluation.keyPhrases.length > 0 && (
        <div className="mt-4 border-t border-indigo-100 pt-3.5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-indigo-900/70">
            Frases clave para llevarte a tu próxima llamada
          </span>
          <div className="mt-2 space-y-2">
            {evaluation.keyPhrases.map((kp, i) => {
              const saved = isPhraseSaved(kp.english);
              return (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white p-2.5 ring-1 ring-slate-200/80"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900">
                      {kp.english}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {kp.spanishMeaning}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleSavePhrase({
                        english: kp.english,
                        spanishMeaning: kp.spanishMeaning,
                        contextTag,
                      })
                    }
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                      saved
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    }`}
                  >
                    {saved ? "Guardada" : "+ Guardar"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
