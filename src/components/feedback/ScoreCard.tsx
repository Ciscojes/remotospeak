"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Play, Square } from "lucide-react";
import { EvaluationResult } from "@/types";

function getScoreBadgeStyle(score: number) {
  if (score >= 80) {
    return {
      ring: "ring-emerald-200 bg-emerald-50 text-emerald-800",
      bar: "bg-emerald-500",
      label: "Listo para llamada real",
    };
  }
  if (score >= 65) {
    return {
      ring: "ring-indigo-200 bg-indigo-50 text-indigo-800",
      bar: "bg-indigo-600",
      label: "Buen nivel B1/B2 · Pulible",
    };
  }
  return {
    ring: "ring-amber-200 bg-amber-50 text-amber-800",
    bar: "bg-amber-500",
    label: "En construcción · Sigue practicando",
  };
}

interface ScoreCardProps {
  evaluation: EvaluationResult;
  userRecordingUrl?: string | null;
  userRecordingDurationSec?: number | null;
}

export function ScoreCard({
  evaluation,
  userRecordingUrl,
  userRecordingDurationSec,
}: ScoreCardProps) {
  const style = getScoreBadgeStyle(evaluation.overallScore);
  const [isPlayingUserAudio, setIsPlayingUserAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [userRecordingUrl]);

  const handleToggleUserAudio = async () => {
    if (!userRecordingUrl) return;

    if (isPlayingUserAudio && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlayingUserAudio(false);
      return;
    }

    const audio = new Audio(userRecordingUrl);
    audioRef.current = audio;
    audio.onended = () => setIsPlayingUserAudio(false);
    audio.onerror = () => setIsPlayingUserAudio(false);
    setIsPlayingUserAudio(true);
    await audio.play().catch(() => setIsPlayingUserAudio(false));
  };

  const metrics = [
    { label: "Claridad de ideas", value: evaluation.scores.clarity },
    { label: "Naturalidad (US)", value: evaluation.scores.naturalness },
    {
      label: "Vocabulario laboral",
      value: evaluation.scores.professionalVocabulary,
    },
  ];

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      {evaluation.isDemoFallback && (
        <div className="mb-3 break-words rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900 ring-1 ring-amber-200 [overflow-wrap:anywhere]">
          <strong>Modo Demo:</strong>{" "}
          {evaluation.apiFallbackReasonEs ? (
            <span>{evaluation.apiFallbackReasonEs}</span>
          ) : (
            <>
              Configura{" "}
              <code className="rounded bg-amber-100 px-1">GEMINI_API_KEY</code>{" "}
              en <code className="rounded bg-amber-100 px-1">.env.local</code>{" "}
              para evaluar tu propio audio en vivo.
            </>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div>
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${style.ring}`}
          >
            {style.label}
          </span>
          <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
            Puntaje de tu respuesta
          </h3>
        </div>
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-slate-900 text-white">
          <span className="text-xl font-black leading-none">
            {evaluation.overallScore}
          </span>
          <span className="mt-0.5 text-[10px] font-medium text-slate-300">
            / 100
          </span>
        </div>
      </div>

      {/* Barras desglosadas */}
      <div className="mt-4 space-y-2.5">
        {metrics.map((m) => (
          <div key={m.label}>
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>{m.label}</span>
              <span>{m.value}/100</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${Math.min(100, Math.max(5, m.value))}%` }}
                className={`h-full rounded-full ${style.bar}`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Lo que hiciste bien */}
      <div className="mt-4 flex items-start gap-2 rounded-2xl bg-emerald-50/70 p-3 text-xs text-emerald-950 ring-1 ring-emerald-200/70">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <p className="leading-relaxed">{evaluation.positiveNoteInSpanish}</p>
      </div>

      {/* Transcripción + Botón "Escuchar cómo soné yo" */}
      <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
        <div className="flex items-center justify-between gap-2">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Lo que escuchamos (Tu transcripción)
          </span>

          {userRecordingUrl && (
            <button
              type="button"
              onClick={handleToggleUserAudio}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              {isPlayingUserAudio ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Play className="h-3 w-3 fill-current text-emerald-400" />
              )}
              <span>
                {isPlayingUserAudio
                  ? "Detener mi audio"
                  : `Oír mi grabación${
                      userRecordingDurationSec
                        ? ` (${userRecordingDurationSec}s)`
                        : ""
                    }`}
              </span>
            </button>
          )}
        </div>

        <p className="mt-2 text-xs italic leading-relaxed text-slate-700">
          &ldquo;{evaluation.transcript}&rdquo;
        </p>
      </div>
    </div>
  );
}
