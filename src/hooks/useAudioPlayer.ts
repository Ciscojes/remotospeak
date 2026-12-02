"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type PlaybackSpeed = "normal" | "slow";

const audioBlobUrlCache = new Map<string, string>();

function pickBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredKeywords = [
    "Google US English",
    "Aria",
    "Jenny",
    "Guy",
    "Samantha",
    "Alex",
    "Natural",
  ];

  const enUsVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith("en-us")
  );
  for (const keyword of preferredKeywords) {
    const match = enUsVoices.find((v) =>
      v.name.toLowerCase().includes(keyword.toLowerCase())
    );
    if (match) return match;
  }

  if (enUsVoices.length > 0) return enUsVoices[0];

  const anyEnglish = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  return anyEnglish ?? null;
}

export function useAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopPlayback = useCallback(() => {
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
      htmlAudioRef.current.currentTime = 0;
      htmlAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setActiveKey(null);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      stopPlayback();
    };
  }, [stopPlayback]);

  const speakWithBrowserFallback = useCallback(
    (text: string, speed: PlaybackSpeed, key: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setIsPlaying(false);
        setActiveKey(null);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = speed === "slow" ? 0.82 : 0.98;

      const bestVoice = pickBestEnglishVoice();
      if (bestVoice) {
        utterance.voice = bestVoice;
      }

      utterance.onstart = () => {
        setIsLoadingAudio(false);
        setIsPlaying(true);
        setActiveKey(key);
      };
      utterance.onend = () => {
        setIsPlaying(false);
        setActiveKey(null);
      };
      utterance.onerror = () => {
        setIsPlaying(false);
        setActiveKey(null);
      };

      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const playEnglishText = useCallback(
    async (
      text: string,
      options?: { speed?: PlaybackSpeed; key?: string; preferBrowserOnly?: boolean }
    ) => {
      const cleanText = text.trim();
      if (!cleanText) return;

      const speed = options?.speed ?? "normal";
      const key = options?.key ?? `${cleanText}-${speed}`;

      if (isPlaying && activeKey === key) {
        stopPlayback();
        return;
      }

      stopPlayback();
      setActiveKey(key);

      // Para leer preguntas cortas de inmediato sin gastar cuota TTS, permitimos modo rápido del navegador
      if (options?.preferBrowserOnly) {
        speakWithBrowserFallback(cleanText, speed, key);
        return;
      }

      const cachedUrl = audioBlobUrlCache.get(cleanText);
      if (cachedUrl) {
        const audio = new Audio(cachedUrl);
        audio.playbackRate = speed === "slow" ? 0.85 : 1.0;
        htmlAudioRef.current = audio;
        audio.onended = () => {
          setIsPlaying(false);
          setActiveKey(null);
        };
        audio.onerror = () => speakWithBrowserFallback(cleanText, speed, key);
        setIsPlaying(true);
        await audio.play().catch(() => {
          speakWithBrowserFallback(cleanText, speed, key);
        });
        return;
      }

      setIsLoadingAudio(true);
      try {
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cleanText }),
        });

        if (!response.ok) {
          speakWithBrowserFallback(cleanText, speed, key);
          return;
        }

        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("audio/")) {
          const blob = await response.blob();
          const objectUrl = URL.createObjectURL(blob);
          audioBlobUrlCache.set(cleanText, objectUrl);

          const audio = new Audio(objectUrl);
          audio.playbackRate = speed === "slow" ? 0.85 : 1.0;
          htmlAudioRef.current = audio;
          audio.onended = () => {
            setIsPlaying(false);
            setActiveKey(null);
          };
          setIsLoadingAudio(false);
          setIsPlaying(true);
          await audio.play();
          return;
        }

        speakWithBrowserFallback(cleanText, speed, key);
      } catch {
        speakWithBrowserFallback(cleanText, speed, key);
      }
    },
    [activeKey, isPlaying, speakWithBrowserFallback, stopPlayback]
  );

  return {
    isPlaying,
    isLoadingAudio,
    activeKey,
    playEnglishText,
    stopPlayback,
  };
}
