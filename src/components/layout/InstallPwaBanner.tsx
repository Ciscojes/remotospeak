"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "remotospeak_pwa_banner_dismissed";

export function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosBrowser, setIsIosBrowser] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as unknown as { standalone?: boolean }).standalone
      );
    setIsStandalone(standalone);

    if (window.sessionStorage.getItem(DISMISSED_KEY) === "1") {
      setDismissed(true);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(ua);
    setIsIosBrowser(ios && !standalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (isStandalone || dismissed || (!deferredPrompt && !isIosBrowser)) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    if (isIosBrowser) {
      setShowIosGuide(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    }
  };

  return (
    <>
      <div className="mx-4 mt-3 flex items-center justify-between gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-3.5 py-2.5 shadow-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Smartphone className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-slate-900">
              Instala RemotoSpeak en tu celular
            </p>
            <p className="truncate text-[11px] text-slate-600">
              Acceso directo en pantalla completa como app nativa
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Instalar</span>
          </button>

          <button
            type="button"
            aria-label="Ocultar aviso de instalación"
            onClick={handleDismiss}
            className="rounded-lg p-1 text-slate-400 hover:bg-indigo-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Guía visual rápida para usuarios de iPhone / Safari */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Instalar en tu iPhone
              </h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setShowIosGuide(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-xs text-slate-700">
              <li className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  1
                </span>
                <span>
                  Toca el botón <strong>Compartir</strong>{" "}
                  <Share className="inline h-3.5 w-3.5 text-indigo-600" /> en la
                  barra inferior de Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  2
                </span>
                <span>
                  Desliza hacia abajo y selecciona{" "}
                  <strong>&ldquo;Agregar a inicio&rdquo;</strong> (*Add to Home
                  Screen*).
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="mt-5 w-full rounded-2xl bg-indigo-600 py-3 text-xs font-extrabold text-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
