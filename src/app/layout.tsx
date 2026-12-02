import type { Metadata, Viewport } from "next";
import "./globals.css";
import { MobileShell } from "@/components/layout/MobileShell";

export const metadata: Metadata = {
  title: "RemotoSpeak | Practica Entrevistas y Reuniones en Inglés sin Presión",
  description:
    "Simulador por voz con IA para profesionales de Latinoamérica (B1/B2). Practica entrevistas remotas y daily standups sin interrupciones y recibe feedback claro en español.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "RemotoSpeak",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-slate-100">
        <MobileShell>{children}</MobileShell>
      </body>
    </html>
  );
}
