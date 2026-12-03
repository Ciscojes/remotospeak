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

export function useVoiceRecorder(
  onMaxDurationReached?: (audio: RecordedAudioPayload) => void
) {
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

  /**
   * Cadena limpia de procesamiento de voz (sin autoGainControl que infle ruido en las pausas):
   * - High-pass 90 Hz: elimina zumbido eléctrico, aire acondicionado y golpes graves.
   * - Low-pass 8000 Hz: recorta siseo agudo / ruido blanco de micrófonos integrados.
   * - Compresor suave: evita saturación al hablar fuerte sin subir el piso de ruido en silencio.
   */
  const buildCleanVoicePipeline = useCallback(
    async (rawStream: MediaStream): Promise<MediaStream> => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new AudioCtx({ sampleRate: 48000 });
        if (ctx.state === "suspended") {
          await ctx.resume();
        }
        audioContextRef.current = ctx;

        const source = ctx.createMediaStreamSource(rawStream);

        const highPass = ctx.createBiquadFilter();
        highPass.type = "highpass";
        highPass.frequency.value = 90;
        highPass.Q.value = 0.7;

        const lowPass = ctx.createBiquadFilter();
        lowPass.type = "lowpass";
        lowPass.frequency.value = 8000;
        lowPass.Q.value = 0.7;

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -24;
        compressor.knee.value = 18;
        compressor.ratio.value = 3;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.2;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;

        source.connect(highPass);
        highPass.connect(lowPass);
        lowPass.connect(compressor);
        compressor.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateLevel = () => {
          if (!audioContextRef.current) return;
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          // Puerta visual suave para que el silencio real marque 0
          const normalized =
            avg < 4 ? 0 : Math.min(100, Math.round((avg / 85) * 100));
          setInputLevel(normalized);
          animFrameRef.current = requestAnimationFrame(updateLevel);
        };
        animFrameRef.current = requestAnimationFrame(updateLevel);

        if (typeof ctx.createMediaStreamDestination === "function") {
          const cleanDestination = ctx.createMediaStreamDestination();
          compressor.connect(cleanDestination);
          if (cleanDestination.stream.getAudioTracks().length > 0) {
            return cleanDestination.stream;
          }
        }

        return rawStream;
      } catch {
        return rawStream;
      }
    },
    []
  );

  const stopAndCollectAudio =
    useCallback((): Promise<RecordedAudioPayload | null> => {
      return new Promise((resolve) => {
        const recorder = mediaRecorderRef.current;
        if (!recorder || recorder.state === "inactive") {
          cleanupResources();
          setStatus("idle");
          resolve(null);
          return;
        }

        recorder.onstop = () => {
          const finalMime =
            recorder.mimeType || mimeTypeRef.current || "audio/webm";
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
      // IMPORTANTE: autoGainControl: false evita que el micrófono infle ruido blanco cuando haces pausas para pensar.
      // echoCancellation: false evita el filtrado telefónico metálico porque no hay audio reproduciéndose al grabar.
      const rawStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 48000,
          noiseSuppression: true,
          autoGainControl: false,
          echoCancellation: false,
        },
      });
      streamRef.current = rawStream;
      chunksRef.current = [];
      elapsedRef.current = 0;
      setElapsedSec(0);

      const cleanStream = await buildCleanVoicePipeline(rawStream);
      const detectedMime = detectSupportedMimeType();
      mimeTypeRef.current = detectedMime || "audio/webm";

      const recorderOptions: MediaRecorderOptions = {
        audioBitsPerSecond: 128000,
        ...(detectedMime ? { mimeType: detectedMime } : {}),
      };

      const recorder = new MediaRecorder(cleanStream, recorderOptions);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      // Grabación continua limpia; se empaqueta al pausar/terminar sin microcortes de 500ms
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setStatus("recording");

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
  }, [
    buildCleanVoicePipeline,
    cleanupResources,
    onMaxDurationReached,
    stopAndCollectAudio,
  ]);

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
