"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookmarkCheck, Crown, Mic, User } from "lucide-react";
import { UsageBadge } from "./UsageBadge";
import { InstallPwaBanner } from "./InstallPwaBanner";
import { useLocalStore } from "@/hooks/useLocalStore";

export function MobileShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useLocalStore();

  const navItems = [
    {
      href: "/practice",
      label: "Practicar",
      icon: Mic,
      active: pathname === "/practice" || pathname === "/",
    },
    {
      href: "/history",
      label: "Mi Repaso",
      icon: BookmarkCheck,
      active: pathname === "/history",
    },
    {
      href: "/pro",
      label: "Plan Pro",
      icon: Crown,
      active: pathname === "/pro",
    },
    {
      href: "/login",
      label: user ? "Cuenta" : "Entrar",
      icon: User,
      active: pathname === "/login",
    },
  ];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white shadow-xl sm:my-0 sm:border-x sm:border-slate-200">
      {/* Top Bar compacta */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-100 bg-white/95 px-4 py-3 backdrop-blur">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Mic className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-slate-900">
              RemotoSpeak
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Inglés remoto sin presión
            </span>
          </div>
        </Link>
        <UsageBadge />
      </header>

      {/* Banner inteligente para instalar la PWA en Android / iPhone */}
      <InstallPwaBanner />

      {/* Contenido principal */}
      <main className="flex-1 px-4 pb-28 pt-4">{children}</main>

      {/* Navegación inferior Mobile-First */}
      <nav
        aria-label="Navegación principal"
        className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 items-center justify-around border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-xs font-semibold transition ${
                item.active
                  ? "text-indigo-600"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  item.active ? "stroke-[2.4px]" : "stroke-[1.9px]"
                }`}
              />
              <span>{item.label}</span>
              {item.href === "/login" && user && (
                <span className="absolute right-5 top-1.5 h-2 w-2 rounded-full bg-emerald-500" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
