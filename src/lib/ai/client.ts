import fs from "node:fs";
import path from "node:path";
import {
  GenerateContentParameters,
  GenerateContentResponse,
  GoogleGenAI,
} from "@google/genai";

function readEnvLocalDevValue(varName: string): string {
  if (process.env.NODE_ENV === "production") return "";
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    if (!fs.existsSync(envPath)) return "";
    const content = fs.readFileSync(envPath, "utf8");
    const regex = new RegExp(
      `^\\s*${varName}\\s*=\\s*["']?([^"'\\r\\n#]+)["']?`,
      "m"
    );
    const match = content.match(regex);
    return match?.[1]?.trim() || "";
  } catch {
    return "";
  }
}

export function getGeminiApiKey(): string {
  const fromDiskDev = readEnvLocalDevValue("GEMINI_API_KEY");
  if (fromDiskDev) return fromDiskDev;
  return (process.env.GEMINI_API_KEY || "").trim();
}

export function isGeminiConfigured(): boolean {
  return getGeminiApiKey().length > 0;
}

export function isDemoFallbackEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE_FALLBACK !== "false";
}

export function createGeminiClient(vertexai = false): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "Falta configurar GEMINI_API_KEY en tu archivo .env.local"
    );
  }

  return new GoogleGenAI({
    apiKey,
    vertexai,
  });
}

function buildFallbackModelList(requestedModel: string): string[] {
  if (requestedModel.includes("tts")) {
    return Array.from(
      new Set([requestedModel, "gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"])
    );
  }
  return Array.from(
    new Set([requestedModel, "gemini-4-hydrogen", "gemini-4-neon", "gemini-3.8-flash"])
  );
}

/**
 * Ejecuta generateContent en Google AI Studio con cascada automática de modelos
 * ante picos temporales de demanda (503 / 429), asegurando alta disponibilidad.
 */
export async function generateContentWithSmartAuth(
  params: GenerateContentParameters
): Promise<GenerateContentResponse> {
  const useVertex = process.env.GEMINI_VERTEX_AI === "true";
  const client = createGeminiClient(useVertex);
  const candidateModels = buildFallbackModelList(params.model);

  const errors: string[] = [];

  for (const modelId of candidateModels) {
    try {
      return await client.models.generateContent({
        ...params,
        model: modelId,
      });
    } catch (err) {
      const msg = sanitizeApiError(err);
      errors.push(`[${modelId}]: ${msg}`);
      // Si es error de autenticación inválida (401/403), no reintentar otros modelos en el mismo endpoint
      if (msg.includes('"code":401') || msg.includes('"code":403')) {
        break;
      }
    }
  }

  throw new Error(errors.join(" | "));
}

export function sanitizeApiError(err: unknown): string {
  const raw =
    err instanceof Error ? err.message : String(err || "Unknown error");
  const redacted = raw
    .replace(/AQ\.[A-Za-z0-9_-]+/g, "AQ.***")
    .replace(/AIza[A-Za-z0-9_-]+/g, "AIza***");
  return redacted.slice(0, 260);
}

export function getGeminiModelName(): string {
  const configured =
    readEnvLocalDevValue("GEMINI_MODEL") ||
    (process.env.GEMINI_MODEL || "").trim();
  if (!configured || configured === "gemini-2.5-flash") {
    return "gemini-3.8-flash";
  }
  return configured;
}

export function getGeminiTtsModelName(): string {
  const configured =
    readEnvLocalDevValue("GEMINI_TTS_MODEL") ||
    (process.env.GEMINI_TTS_MODEL || "").trim();
  if (!configured || configured === "gemini-2.5-flash-preview-tts") {
    return "gemini-3.8-flash-tts";
  }
  return configured;
}

export function normalizeAudioMimeType(rawMime: string): string {
  const base = (rawMime || "audio/webm").split(";")[0].trim().toLowerCase();
  if (
    base === "audio/webm" ||
    base === "audio/mp4" ||
    base === "audio/mpeg" ||
    base === "audio/mp3" ||
    base === "audio/wav" ||
    base === "audio/ogg" ||
    base === "audio/aac"
  ) {
    return base;
  }
  return "audio/webm";
}
