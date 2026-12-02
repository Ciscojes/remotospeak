"use client";

import { useState } from "react";
import {
  Check,
  Keyboard,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  RecordedAudioPayload,
  useVoiceRecorder,
} from "@/hooks/useVoiceRecorder";

interface PatientRecorderProps {
  isEvaluating: boolean;
  onSubmitAudio: (payload: RecordedAudioPayload) => void;
  onSubmitText: (text: string) => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PatientRecorder({
  isEvaluating,
  onSubmitAudio,
  onSubmitText,
}: PatientRecorderProps) {
  const [showTextMode, setShowTextMode] = useState(false);
  const [textDraft, setTextDraft] = useState("");

  const {
    status,
    elapsedSec,
    maxSeconds,
    inputLevel,
    errorEs,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndCollectAudio,
    cancelRecording,
  } = useVoiceRecorder((autoStoppedPayload) => {
    onSubmitAudio(autoStoppedPayload);
  });

  const handleManualFinish = async () => {
    const payload = await stopAndCollectAudio();
    if (payload) {
      onSubmitAudio(payload);
    }
  };

  const handleTextSend = () => {
    if (textDraft.trim().length < 3) return;
    onSubmitText(textDraft.trim());
  };

  if (isEvaluating) {
    return (
      <div className="rounded-3xl border border-indigo-100 bg-indigo-50/70 p-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-md">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
        <h3 className="mt-4 text-sm font-bold text-slate-900">
          Transcribiendo y analizando tu respuesta...
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          Identificando tus 3 mejoras clave en español y armando tu versión
          nativa en inglés.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Tarjeta del Grabador Manual Paciente */}
      <div className="rounded-3xl border border-slate-200 bg-slate-50/80 p-5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            <span>Modo Paciente (Control Manual)</span>
          </span>
          <span className="font-mono text-xs font-bold text-slate-600">
            {formatDuration(elapsedSec)} / {formatDuration(maxSeconds)}
          </span>
        </div>

        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
          Haz todas las pausas que necesites para pensar tus ideas en inglés.{" "}
          <strong className="font-semibold text-slate-800">
            La grabación nunca se corta sola
          </strong>{" "}
          hasta que tú pulses &ldquo;Terminar respuesta&rdquo;.
        </p>

        {/* Estado IDLE: Botón grande manual para empezar */}
        {status === "idle" && (
          <div className="mt-5 flex flex-col items-center">
            <button
              type="button"
              onClick={startRecording}
              className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-indigo-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.99]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
                <Mic className="h-5 w-5" />
              </span>
              <span>Empezar a hablar</span>
            </button>
          </div>
        )}

        {/* Estado RECORDING o PAUSED: Controles manuales explícitos */}
        {(status === "recording" || status === "paused") && (
          <div className="mt-5 space-y-4">
            {/* Indicador visual de voz / estado */}
            <div className="flex flex-col items-center rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    status === "recording"
                      ? "animate-pulse bg-rose-500"
                      : "bg-amber-500"
                  }`}
                />
                <span className="text-xs font-bold text-slate-800">
                  {status === "recording"
                    ? "Escuchando... habla con calma"
                    : "Grabación en pausa — ordena tus ideas"}
                </span>
              </div>

              {/* Barras dinámicas de volumen de micrófono */}
              <div className="mt-3 flex h-8 items-end justify-center gap-1">
                {Array.from({ length: 14 }).map((_, idx) => {
                  const distanceFromCenter = Math.abs(6.5 - idx);
                  const weight = Math.max(0.25, 1 - distanceFromCenter * 0.12);
                  const barHeight =
                    status === "paused"
                      ? 20
                      : Math.max(18, Math.min(100, inputLevel * weight + 15));
                  return (
                    <span
                      key={idx}
                      style={{ height: `${barHeight}%` }}
                      className={`w-1.5 rounded-full transition-all duration-75 ${
                        status === "recording"
                          ? "bg-indigo-500"
                          : "bg-amber-300"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Botón Principal Manual: Terminar respuesta */}
            <button
              type="button"
              onClick={handleManualFinish}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-4 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              <Check className="h-5 w-5 stroke-[2.5px]" />
              <span>Terminar respuesta y evaluar</span>
            </button>

            {/* Botones Secundarios Manuales: Pausar/Reanudar y Repetir */}
            <div className="grid grid-cols-2 gap-2.5">
              {status === "recording" ? (
                <button
                  type="button"
                  onClick={pauseRecording}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                >
                  <Pause className="h-4 w-4 text-amber-600" />
                  <span>Pausar para pensar</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resumeRecording}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                >
                  <Play className="h-4 w-4" />
                  <span>Seguir hablando</span>
                </button>
              )}

              <button
                type="button"
                onClick={cancelRecording}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Empezar de nuevo</span>
              </button>
            </div>
          </div>
        )}

        {errorEs && (
          <div className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800 ring-1 ring-rose-200">
            {errorEs}
          </div>
        )}
      </div>

      {/* Alternativa accesible por texto (para lugares públicos o sin micrófono) */}
      {status === "idle" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <button
            type="button"
            onClick={() => setShowTextMode((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <span className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-slate-400" />
              <span>¿Estás en un lugar ruidoso? Escribir respuesta en inglés</span>
            </span>
            <span className="text-indigo-600">
              {showTextMode ? "Ocultar" : "Abrir"}
            </span>
          </button>

          {showTextMode && (
            <div className="mt-3 space-y-2.5">
              <textarea
                rows={3}
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                placeholder="Write how you would answer this in English..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              <button
                type="button"
                disabled={textDraft.trim().length < 3}
                onClick={handleTextSend}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Evaluar respuesta escrita</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
