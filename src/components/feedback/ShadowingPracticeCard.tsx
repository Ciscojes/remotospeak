"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Headphones,
  Mic,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from "lucide-react";
import {
  RecordedAudioPayload,
  useVoiceRecorder,
} from "@/hooks/useVoiceRecorder";

interface ShadowingPracticeCardProps {
  nativeText: string;
  onPlayNative: () => void;
  isNativePlaying: boolean;
}

export function ShadowingPracticeCard({
  nativeText,
  onPlayNative,
  isNativePlaying,
}: ShadowingPracticeCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [shadowUrl, setShadowUrl] = useState<string | null>(null);
  const [isPlayingSelf, setIsPlayingSelf] = useState(false);
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);

  const {
    status,
    elapsedSec,
    inputLevel,
    errorEs,
    startRecording,
    stopAndCollectAudio,
    cancelRecording,
  } = useVoiceRecorder((autoStopped: RecordedAudioPayload) => {
    const url = URL.createObjectURL(autoStopped.blob);
    setShadowUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
  });

  useEffect(() => {
    return () => {
      if (selfAudioRef.current) {
        selfAudioRef.current.pause();
      }
      if (shadowUrl) {
        URL.revokeObjectURL(shadowUrl);
      }
    };
  }, [shadowUrl]);

  // Limpiar grabación de shadowing si cambia la pregunta/texto nativo
  useEffect(() => {
    setShadowUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setIsOpen(false);
  }, [nativeText]);

  const handleFinishShadow = async () => {
    const payload = await stopAndCollectAudio();
    if (payload) {
      const url = URL.createObjectURL(payload.blob);
      setShadowUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    }
  };

  const togglePlaySelf = async () => {
    if (!shadowUrl) return;

    if (isPlayingSelf && selfAudioRef.current) {
      selfAudioRef.current.pause();
      selfAudioRef.current.currentTime = 0;
      setIsPlayingSelf(false);
      return;
    }

    const audio = new Audio(shadowUrl);
    selfAudioRef.current = audio;
    audio.onended = () => setIsPlayingSelf(false);
    audio.onerror = () => setIsPlayingSelf(false);
    setIsPlayingSelf(true);
    await audio.play().catch(() => setIsPlayingSelf(false));
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/60 px-3.5 py-2.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100/70"
      >
        <Mic className="h-4 w-4" />
        <span>Practicar leyendo esta versión en voz alta (Shadowing gratis)</span>
      </button>
    );
  }

  return (
    <div className="mt-3.5 rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-800">
          <Headphones className="h-4 w-4 text-indigo-600" />
          <span>Estudio de Shadowing (Sin gastar créditos)</span>
        </span>
        <button
          type="button"
          onClick={() => {
            cancelRecording();
            setIsOpen(false);
          }}
          className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
        >
          Cerrar
        </button>
      </div>

      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
        Lee en voz alta el texto nativo de arriba imitando las pausas y ritmo, y
        luego compara tu voz con la del hablante nativo.
      </p>

      {/* Estado 1: Listo para grabar */}
      {status === "idle" && !shadowUrl && (
        <button
          type="button"
          onClick={startRecording}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-slate-800"
        >
          <Mic className="h-4 w-4 text-emerald-400" />
          <span>Grabarme leyendo la versión nativa</span>
        </button>
      )}

      {/* Estado 2: Grabando lectura */}
      {status !== "idle" && (
        <div className="mt-3 space-y-2.5">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
              <span>Leyendo en voz alta ({elapsedSec}s)</span>
            </span>
            <div className="flex h-4 items-end gap-0.5">
              {[0.5, 0.85, 1, 0.75, 0.45].map((w, i) => (
                <span
                  key={i}
                  style={{
                    height: `${Math.max(25, Math.min(100, inputLevel * w + 15))}%`,
                  }}
                  className="w-1 rounded-full bg-indigo-600 transition-all duration-75"
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleFinishShadow}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
            >
              <Check className="h-4 w-4" />
              <span>Listo, escucharme</span>
            </button>
            <button
              type="button"
              onClick={cancelRecording}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Cancelar</span>
            </button>
          </div>
        </div>
      )}

      {/* Estado 3: Comparación A/B inmediata */}
      {status === "idle" && shadowUrl && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={togglePlaySelf}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
            >
              {isPlayingSelf ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current text-emerald-400" />
              )}
              <span>{isPlayingSelf ? "Detenerme" : "1. Escuchar mi voz"}</span>
            </button>

            <button
              type="button"
              onClick={onPlayNative}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700"
            >
              {isNativePlaying ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span>{isNativePlaying ? "Detener" : "2. Oír al nativo"}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (selfAudioRef.current) {
                selfAudioRef.current.pause();
                setIsPlayingSelf(false);
              }
              startRecording();
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Intentar otra toma para sonar aún más natural</span>
          </button>
        </div>
      )}

      {errorEs && (
        <p className="mt-2 text-[11px] font-medium text-rose-700">{errorEs}</p>
      )}
    </div>
  );
}
