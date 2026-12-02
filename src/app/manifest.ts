import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RemotoSpeak — Simulador de Entrevistas y Reuniones en Inglés",
    short_name: "RemotoSpeak",
    description:
      "Practica entrevistas y reuniones remotas en inglés a tu ritmo, sin interrupciones, con correcciones en español.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#4f46e5",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
