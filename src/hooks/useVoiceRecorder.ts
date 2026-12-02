"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderStatus = "idle" | "recording" | "paused";

export interface RecordedAudioPayload {
  blob: Blob;
  mimeType: string;
  durationSec: number;
}

const MAX_SECONDS = Number(process.env.NEXT_PUBLIC_MAX_AUDIO_SECONDS || 120);

function detectSupportedMimeType(): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return "audio/webm";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

export function useVoiceRecorder(onMaxDurationReached?: (audio: RecordedAudioPayload) => void) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [inputLevel, setInputLevel] = useState(0);
  const [errorEs, setErrorEs] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const elapsedRef = useRef(0);
  const mimeTypeRef = useRef("audio/webm");

  const cleanupResources = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setInputLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  const startMeter = useCallback((stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        if (!audioContextRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((avg / 90) * 100));
        setInputLevel(normalized);
        animFrameRef.current = requestAnimationFrame(updateLevel);
      };

      animFrameRef.current = requestAnimationFrame(updateLevel);
    } catch {
      // Si el navegador bloquea AudioContext secundario, la grabación igual continúa sin problema
    }
  }, []);

  const stopAndCollectAudio = useCallback((): Promise<RecordedAudioPayload | null> => {
    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === "inactive") {
        cleanupResources();
        setStatus("idle");
        resolve(null);
        return;
      }

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeTypeRef.current || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        const durationSec = Math.max(1, elapsedRef.current);

        chunksRef.current = [];
        mediaRecorderRef.current = null;
        cleanupResources();
        setStatus("idle");
        setElapsedSec(0);
        elapsedRef.current = 0;

        if (blob.size === 0) {
          resolve(null);
          return;
        }

        resolve({
          blob,
          mimeType: finalMime,
          durationSec,
        });
      };

      recorder.stop();
    });
  }, [cleanupResources]);

  const startRecording = useCallback(async () => {
    setErrorEs(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorEs(
        "Tu navegador no permite acceso al micrófono en esta ventana. Puedes usar la opción de escribir tu respuesta abajo."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];
      elapsedRef.current = 0;
      setElapsedSec(0);

      const detectedMime = detectSupportedMimeType();
      mimeTypeRef.current = detectedMime || "audio/webm";

      const recorder = detectedMime
        ? new MediaRecorder(stream, { mimeType: detectedMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      // Recolectamos fragmentos cada 500ms, NUNCA cortamos por silencio
      recorder.start(500);
      mediaRecorderRef.current = recorder;
      setStatus("recording");
      startMeter(stream);

      timerRef.current = setInterval(() => {
        if (mediaRecorderRef.current?.state === "recording") {
          elapsedRef.current += 1;
          setElapsedSec(elapsedRef.current);

          if (elapsedRef.current >= MAX_SECONDS) {
            stopAndCollectAudio().then((payload) => {
              if (payload && onMaxDurationReached) {
                onMaxDurationReached(payload);
              }
            });
          }
        }
      }, 1000);
    } catch {
      cleanupResources();
      setStatus("idle");
      setErrorEs(
        "No pudimos acceder a tu micrófono. Revisa el permiso del navegador o usa el modo de texto."
      );
    }
  }, [cleanupResources, onMaxDurationReached, startMeter, stopAndCollectAudio]);

  const pauseRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.pause();
      setStatus("paused");
      setInputLevel(0);
    }
  }, []);

  const resumeRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === "paused") {
      recorder.resume();
      setStatus("recording");
    }
  }, []);

  const cancelRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }
    chunksRef.current = [];
    mediaRecorderRef.current = null;
    cleanupResources();
    setStatus("idle");
    setElapsedSec(0);
    elapsedRef.current = 0;
  }, [cleanupResources]);

  return {
    status,
    elapsedSec,
    maxSeconds: MAX_SECONDS,
    inputLevel,
    errorEs,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndCollectAudio,
    cancelRecording,
  };
}
