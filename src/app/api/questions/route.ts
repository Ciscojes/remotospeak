import { NextRequest, NextResponse } from "next/server";
import { getScenarioById } from "@/lib/scenarios";
import {
  generateContentWithSmartAuth,
  getGeminiModelName,
  isGeminiConfigured,
} from "@/lib/ai/client";
import { CUSTOM_QUESTIONS_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { QUESTIONS_RESPONSE_SCHEMA } from "@/lib/ai/schemas";
import { checkIpRateLimit, getClientIp } from "@/lib/rateLimit";
import { PracticeQuestion } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const scenarioId = String(body.scenarioId || "general");
    const jobDescription = String(body.jobDescription || "").trim();

    const scenario = getScenarioById(scenarioId);

    // Si no pegó una vacante personalizada, devolvemos el set curado al instante (0ms y $0 costo API)
    if (!jobDescription || jobDescription.length < 25) {
      return NextResponse.json({
        questions: scenario.defaultQuestions,
        customized: false,
      });
    }

    // Si pegó una vacante pero aún no configuró GEMINI_API_KEY, adaptamos el set base sin romper el flujo
    if (!isGeminiConfigured()) {
      return NextResponse.json({
        questions: scenario.defaultQuestions,
        customized: false,
        noticeEs:
          "Usando preguntas base del rol (configura GEMINI_API_KEY en .env.local para personalizar con IA tu vacante pegada).",
      });
    }

    const rate = checkIpRateLimit({
      ip: getClientIp(req),
      bucket: "custom_questions",
      maxRequests: 15,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json({
        questions: scenario.defaultQuestions,
        customized: false,
        noticeEs:
          "Límite de vacantes personalizadas por hora alcanzado; usando preguntas curadas del puesto.",
      });
    }

    const clippedJd = jobDescription.slice(0, 3500);

    const response = await generateContentWithSmartAuth({
      model: getGeminiModelName(),
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Rol base seleccionado: ${scenario.roleEn} (${scenario.titleEs})\n\nDescripción de la vacante real:\n"""\n${clippedJd}\n"""\n\nGenera las 3 preguntas de entrevista específicas para esta vacante.`,
            },
          ],
        },
      ],
      config: {
        systemInstruction: CUSTOM_QUESTIONS_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: QUESTIONS_RESPONSE_SCHEMA,
        temperature: 0.5,
      },
    });

    const parsed = JSON.parse(response.text || "{}") as {
      questions?: Omit<PracticeQuestion, "id">[];
    };

    if (!parsed.questions || parsed.questions.length === 0) {
      return NextResponse.json({
        questions: scenario.defaultQuestions,
        customized: false,
      });
    }

    const questions: PracticeQuestion[] = parsed.questions
      .slice(0, 3)
      .map((q, index) => ({
        id: `custom-${Date.now()}-${index + 1}`,
        englishPrompt: q.englishPrompt,
        spanishHint: q.spanishHint,
        tipInSpanish: q.tipInSpanish,
      }));

    return NextResponse.json({
      questions,
      customized: true,
    });
  } catch (error) {
    console.error("[/api/questions] Error:", error);
    return NextResponse.json(
      {
        errorEs:
          "No pudimos generar preguntas personalizadas en este momento. Intenta de nuevo.",
      },
      { status: 500 }
    );
  }
}
