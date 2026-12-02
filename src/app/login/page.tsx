"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Database,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLocalStore } from "@/hooks/useLocalStore";

export default function LoginPage() {
  const router = useRouter();
  const { hydrated, user, isSupabaseConfigured, usage, signOut } =
    useLocalStore();

  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [messageEs, setMessageEs] = useState<string | null>(null);
  const [errorEs, setErrorEs] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setErrorEs(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setIsSubmitting(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setErrorEs(
        `No pudimos iniciar Google OAuth (${error.message}). Verifica que el proveedor Google esté activo en Supabase Authentication -> Providers, o entra con correo abajo.`
      );
      setIsSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorEs(null);
    setMessageEs(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    if (!email.trim() || password.length < 6) {
      setErrorEs("Ingresa un correo válido y una contraseña de al menos 6 caracteres.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) {
          setErrorEs(error.message);
        } else if (data.session) {
          router.push("/practice");
        } else {
          setMessageEs(
            "¡Cuenta creada! Revisa tu bandeja de correo para confirmar tu cuenta (o desactiva 'Confirm email' en Supabase Auth para acceso directo en pruebas)."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorEs(
            "Credenciales inválidas o cuenta aún no registrada. Prueba en la pestaña 'Crear cuenta'."
          );
        } else {
          router.push("/practice");
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="space-y-4 py-4">
        <div className="h-44 animate-pulse rounded-3xl bg-slate-200/70" />
      </div>
    );
  }

  // CASO 1: Supabase aún no tiene URL/Key en .env.local -> Guía clara de activación
  if (!isSupabaseConfigured) {
    return (
      <div className="space-y-5">
        <section className="rounded-3xl border border-indigo-200 bg-indigo-50/60 p-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
            <Database className="h-3.5 w-3.5" />
            <span>Supabase listo para conectar</span>
          </div>

          <h1 className="mt-3 text-lg font-extrabold text-slate-900">
            Conecta tu proyecto de Supabase en 3 minutos
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Toda la arquitectura de Login con Google, correo, base de datos
            PostgreSQL y control de cuotas en servidor ya está programada. Solo
            agrega tus claves en <code className="font-bold">.env.local</code>:
          </p>

          <ol className="mt-4 space-y-2.5 text-xs text-slate-700">
            <li className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/80">
              <strong>1. Crea un proyecto gratis</strong> en{" "}
              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-indigo-600 underline"
              >
                supabase.com/dashboard
              </a>
              .
            </li>
            <li className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/80">
              <strong>2. Ejecuta el SQL:</strong> Abre <em>SQL Editor</em> en
              Supabase, pega el contenido de{" "}
              <code className="rounded bg-slate-100 px-1 font-bold">
                supabase/schema.sql
              </code>{" "}
              y dale a <strong>Run</strong>.
            </li>
            <li className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/80">
              <strong>3. Pega tus variables</strong> desde{" "}
              <em>Project Settings → API</em> en{" "}
              <code className="rounded bg-slate-100 px-1 font-bold">
                .env.local
              </code>
              :
              <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-900 p-2.5 text-[10px] text-slate-100">
{`NEXT_PUBLIC_SUPABASE_URL="https://xxxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..."`}
              </pre>
            </li>
          </ol>

          <p className="mt-3 text-[11px] text-slate-500">
            Mientras tanto, la app sigue funcionando normalmente en modo local
            sin bloquearte.
          </p>
        </section>

        <Link
          href="/practice"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-xs font-extrabold text-white shadow-md hover:bg-indigo-700"
        >
          <span>Seguir practicando en modo local</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  // CASO 2: Usuario autenticado en la nube
  if (user) {
    return (
      <div className="space-y-5">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <UserCheck className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <Cloud className="h-3.5 w-3.5" />
                <span>Sincronizado en la nube</span>
              </span>
              <h1 className="truncate text-sm font-extrabold text-slate-900">
                {user.email}
              </h1>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-700 ring-1 ring-slate-200/70">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Plan en servidor:</span>
              <span className="font-extrabold uppercase text-indigo-700">
                {usage.plan === "pro_simulated" ? "PRO" : "FREE"}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="font-semibold">Diagnóstico usado:</span>
              <span>
                {usage.diagnosticUsed} / {usage.diagnosticLimit}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="font-semibold">Total evaluadas:</span>
              <span>{usage.totalEvaluated}</span>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            <Link
              href="/practice"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-xs font-extrabold text-white hover:bg-indigo-700"
            >
              <span>Ir al simulador de voz</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={signOut}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // CASO 3: Formulario de Login con Google + Email/Password
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900">
          Guarda tu progreso y tus frases en la nube
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Accede desde tu computadora o celular y desbloquea tus 3 preguntas de
          diagnóstico gratuito sincronizadas.
        </p>
      </div>

      {/* Botón 1 clic Google OAuth */}
      <button
        type="button"
        disabled={isSubmitting}
        onClick={handleGoogleLogin}
        className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-300 bg-white px-5 py-3.5 text-xs font-extrabold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"
          />
          <path
            fill="#34A853"
            d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96h-4.01v3.14C3.515 21.3 7.615 24 12.255 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.535 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62h-4.01C.705 8.24.255 10.06.255 12s.45 3.76 1.27 5.38l4.01-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0 7.615 0 3.515 2.7 1.525 6.62l4.01 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span>Continuar con Google</span>
      </button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-slate-200" />
        <span className="mx-3 shrink text-[11px] font-semibold text-slate-400">
          o con tu correo electrónico
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      {/* Formulario Email + Contraseña */}
      <form
        onSubmit={handleEmailAuth}
        className="space-y-3.5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setAuthMode("signin");
              setErrorEs(null);
              setMessageEs(null);
            }}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              authMode === "signin"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600"
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("signup");
              setErrorEs(null);
              setMessageEs(null);
            }}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              authMode === "signup"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600"
            }`}
          >
            Crear cuenta gratis
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">
            Correo electrónico
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@correo.com"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">
            Contraseña
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          />
        </div>

        {errorEs && (
          <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800 ring-1 ring-rose-200">
            {errorEs}
          </div>
        )}

        {messageEs && (
          <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-900 ring-1 ring-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{messageEs}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Mail className="h-4 w-4" />
          )}
          <span>
            {authMode === "signup"
              ? "Crear mi cuenta gratis"
              : "Entrar a mi cuenta"}
          </span>
        </button>
      </form>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <span>Protegido con Row Level Security en PostgreSQL</span>
      </div>
    </div>
  );
}
