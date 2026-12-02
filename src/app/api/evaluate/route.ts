import { NextRequest, NextResponse } from "next/server";
import {
  generateContentWithSmartAuth,
  getGeminiModelName,
  isDemoFallbackEnabled,
  isGeminiConfigured,
  normalizeAudioMimeType,
  sanitizeApiError,
} from "@/lib/ai/client";
import { EVALUATION_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { EVALUATION_RESPONSE_SCHEMA } from "@/lib/ai/schemas";
import { checkIpRateLimit, getClientIp } from "@/lib/rateLimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EvaluationResult } from "@/types";

const MAX_AUDIO_BYTES = 12 * 1024 * 1024; // 12 MB límite de seguridad
const FREE_DIAGNOSTIC_LIMIT = Number(
  process.env.NEXT_PUBLIC_FREE_DIAGNOSTIC_QUESTIONS || 3
);

function buildDemoEvaluation(
  textAnswer: string | null,
  scenarioTitle: string,
  apiFallbackReasonEs?: string
): EvaluationResult {
  const sampleTranscript =
    textAnswer && textAnswer.trim().length > 0
      ? textAnswer.trim()
      : "Well, I have three years working in remote teams and I am responsible of helping clients when they have problems with the platform and make reports for my boss.";

  return {
    transcript: sampleTranscript,
    overallScore: 76,
    scores: {
      clarity: 80,
      naturalness: 71,
      professionalVocabulary: 77,
    },
    positiveNoteInSpanish:
      "¡Buen trabajo! Fuiste directo al grano y conectaste tu experiencia práctica con lo que busca el puesto.",
    topMistakes: [
      {
        whatYouSaid: "I have three years working...",
        explanationInSpanish:
          "Traducción literal de 'tengo 3 años trabajando'. En inglés laboral se usa 'I've been working' para acciones que empezaron en el pasado y continúan hoy.",
        betterEnglish: "I've been working with remote teams for three years.",
      },
      {
        whatYouSaid: "I am responsible of helping...",
        explanationInSpanish:
          "Después de 'responsible' siempre va 'for' (no 'of'), o mejor aún, usa verbos de impacto directo como 'I handle' o 'I lead'.",
        betterEnglish:
          "I'm responsible for supporting clients / I handle client escalations.",
      },
      {
        whatYouSaid: "...make reports for my boss",
        explanationInSpanish:
          "'Make reports' se entiende, pero en empresas de EE. UU. suena mucho más profesional decir 'put together reports' o 'share weekly updates with my manager'.",
        betterEnglish:
          "I put together weekly performance updates for my manager.",
      },
    ],
    improvedResponse:
      "I've been working with remote teams for the past three years. In my day-to-day, I handle client issues on the platform to make sure they get resolved quickly, and I also put together weekly progress updates so my manager always has clear visibility.",
    improvedResponseNoteEs: `Esta versión conserva tu misma idea para "${scenarioTitle}", pero usa conectores naturales de oficina en EE. UU. ("day-to-day", "put together", "clear visibility").`,
    keyPhrases: [
      {
        english:
          "I've been working with remote teams for the past three years.",
        spanishMeaning:
          "Llevo los últimos tres años trabajando con equipos remotos.",
      },
      {
        english:
          "I put together weekly updates so my manager has clear visibility.",
        spanishMeaning:
          "Preparo reportes semanales para que mi jefe tenga visibilidad clara.",
      },
    ],
    isDemoFallback: true,
    apiFallbackReasonEs,
  };
}

export async function POST(req: NextRequest) {
  let textAnswer: string | null = null;
  let scenarioTitle = "Remote Role";

  try {
    // 1. Protección por IP contra abuso de API (máx 20 evaluaciones por hora por IP)
    const clientIp = getClientIp(req);
    const rate = checkIpRateLimit({
      ip: clientIp,
      bucket: "evaluate",
      maxRequests: 20,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          errorEs: `Has enviado demasiadas evaluaciones seguidas. Espera ${Math.ceil(
            rate.retryAfterSec / 60
          )} min para proteger el uso justo.`,
        },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const questionPrompt = String(formData.get("questionPrompt") || "").trim();
    const spanishHint = String(formData.get("spanishHint") || "").trim();
    const tipInSpanish = String(formData.get("tipInSpanish") || "").trim();
    const questionId = String(formData.get("questionId") || "q-1").trim();
    const questionIndex = Number(formData.get("questionIndex") || 1);
    const sessionId = String(
      formData.get("sessionId") || `sess-${Date.now()}`
    ).trim();
    const scenarioId = String(formData.get("scenarioId") || "general").trim();
    scenarioTitle = String(
      formData.get("scenarioTitle") || "Remote Role"
    ).trim();
    const mode = String(formData.get("mode") || "interview").trim();
    textAnswer = formData.get("textAnswer")
      ? String(formData.get("textAnswer")).trim()
      : null;
    const audioFile = formData.get("audio") as File | null;

    if (!questionPrompt) {
      return NextResponse.json(
        { errorEs: "Falta la pregunta de referencia para evaluar." },
        { status: 400 }
      );
    }

    if (!audioFile && (!textAnswer || textAnswer.length < 3)) {
      return NextResponse.json(
        {
          errorEs:
            "Graba tu respuesta con el botón manual o escribe al menos una frase para evaluarla.",
        },
        { status: 400 }
      );
    }

    if (audioFile && audioFile.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        {
          errorEs:
            "El archivo de audio supera el límite permitido (máx. 2 minutos). Intenta una respuesta más concisa.",
        },
        { status: 413 }
      );
    }

    // 2. Si Supabase está configurado, verificamos sesión y cuota en servidor ANTES de gastar tokens de Gemini
    const supabase = await createSupabaseServerClient();
    let authenticatedUserId: string | null = null;

    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        // Regla sin fricción: permitimos la Pregunta 1 como prueba rápida por IP (máx 1 por día sin cuenta)
        const guestTrial = checkIpRateLimit({
          ip: clientIp,
          bucket: "guest_first_question",
          maxRequests: 1,
          windowMs: 24 * 60 * 60 * 1000,
        });

        if (!guestTrial.allowed || questionIndex > 1) {
          return NextResponse.json(
            {
              requiresAuth: true,
              errorEs:
                "Inicia sesión gratis con Google o tu correo para guardar tu avance y desbloquear las preguntas 2 y 3.",
            },
            { status: 401 }
          );
        }
      } else {
        authenticatedUserId = user.id;
        // Pre-chequeo rápido de cuota en profiles para no gastar llamada a Gemini si ya agotó su plan
        const { data: profile } = await supabase
          .from("profiles")
          .select(
            "plan, diagnostic_used, daily_date, daily_used, week_start_date, weekly_used"
          )
          .eq("id", user.id)
          .maybeSingle();

        if (profile) {
          const todayIso = new Date().toISOString().slice(0, 10);
          const dailyUsedToday =
            String(profile.daily_date) === todayIso
              ? Number(profile.daily_used || 0)
              : 0;

          if (
            profile.plan === "free" &&
            Number(profile.diagnostic_used || 0) >= FREE_DIAGNOSTIC_LIMIT
          ) {
            return NextResponse.json(
              {
                quotaExceeded: true,
                reason: "diagnostic_completed",
                errorEs:
                  "Ya completaste las 3 preguntas de tu diagnóstico gratuito.",
              },
              { status: 402 }
            );
          }

          if (profile.plan === "pro" && dailyUsedToday >= 15) {
            return NextResponse.json(
              {
                quotaExceeded: true,
                reason: "daily_limit_reached",
                errorEs: "Alcanzaste tu límite de uso justo de 15 respuestas hoy.",
              },
              { status: 402 }
            );
          }
        }
      }
    }

    // 3. Evaluar con Gemini (o Modo Demo si falta API key)
    let finalEvaluation: EvaluationResult;

    if (!isGeminiConfigured()) {
      if (isDemoFallbackEnabled()) {
        finalEvaluation = buildDemoEvaluation(textAnswer, scenarioTitle);
      } else {
        return NextResponse.json(
          {
            errorEs:
              "Falta configurar la variable GEMINI_API_KEY en tu archivo .env.local.",
          },
          { status: 503 }
        );
      }
    } else {
      const contextHeader = `
Contexto de práctica: ${
        mode === "daily_work"
          ? "Simulación de reunión laboral diaria ('Ya conseguí el trabajo')"
          : "Simulación de entrevista laboral remota"
      }
Escenario / Rol: ${scenarioTitle}
Pregunta o situación en inglés hecha al usuario:
"${questionPrompt}"
`.trim();

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (audioFile && audioFile.size > 0) {
        const arrayBuffer = await audioFile.arrayBuffer();
        const base64Audio = Buffer.from(arrayBuffer).toString("base64");
        const mimeType = normalizeAudioMimeType(audioFile.type);

        parts.push({
          text: `${contextHeader}\n\nEscucha el audio adjunto con la respuesta del candidato en inglés, transcríbelo fielmente y genera el feedback completo en JSON.`,
        });
        parts.push({
          inlineData: {
            mimeType,
            data: base64Audio,
          },
        });
      } else if (textAnswer) {
        parts.push({
          text: `${contextHeader}\n\nRespuesta escrita por el candidato:\n"""\n${textAnswer}\n"""\n\nCopia exactamente este texto en "transcript" y genera el feedback completo en JSON.`,
        });
      }

      try {
        const response = await generateContentWithSmartAuth({
          model: getGeminiModelName(),
          contents: [
            {
              role: "user",
              parts,
            },
          ],
          config: {
            systemInstruction: EVALUATION_SYSTEM_PROMPT,
            responseMimeType: "application/json",
            responseSchema: EVALUATION_RESPONSE_SCHEMA,
            temperature: 0.35,
          },
        });

        const rawJson = response.text || "{}";
        const parsed = JSON.parse(rawJson) as EvaluationResult;
        finalEvaluation = {
          ...parsed,
          topMistakes: (parsed.topMistakes || []).slice(0, 3),
          keyPhrases: (parsed.keyPhrases || []).slice(0, 2),
          isDemoFallback: false,
        };
      } catch (aiError) {
        const detail = sanitizeApiError(aiError);
        console.error("[/api/evaluate] Gemini API error:", detail);

        if (isDemoFallbackEnabled()) {
          finalEvaluation = buildDemoEvaluation(
            textAnswer,
            scenarioTitle,
            `La API devolvió un aviso (${detail}). Se muestra evaluación de respaldo Demo mientras verificas tu GEMINI_API_KEY.`
          );
        } else {
          return NextResponse.json(
            { errorEs: `Error de Gemini API: ${detail}` },
            { status: 502 }
          );
        }
      }
    }

    // 4. Si hay usuario autenticado en Supabase, descontamos 1 crédito vía RPC atómica y guardamos el intento en PostgreSQL
    let savedOnServer = false;
    if (supabase && authenticatedUserId) {
      const { data: quotaRpc, error: rpcError } = await supabase.rpc(
        "consume_evaluation_quota",
        {
          p_free_diagnostic_limit: FREE_DIAGNOSTIC_LIMIT,
          p_pro_daily_limit: 15,
          p_pro_weekly_limit: 75,
        }
      );

      if (!rpcError && quotaRpc && quotaRpc.allowed === false) {
        return NextResponse.json(
          {
            quotaExceeded: true,
            reason: quotaRpc.reason || "diagnostic_completed",
            errorEs: "Alcanzaste el límite de evaluaciones de tu plan.",
          },
          { status: 402 }
        );
      }

      const { error: insertError } = await supabase
        .from("practice_attempts")
        .insert({
          user_id: authenticatedUserId,
          session_id: sessionId,
          mode: mode === "daily_work" ? "daily_work" : "interview",
          scenario_id: scenarioId,
          scenario_title: scenarioTitle,
          question_index: questionIndex,
          question: {
            id: questionId,
            englishPrompt: questionPrompt,
            spanishHint,
            tipInSpanish,
          },
          evaluation: finalEvaluation,
          overall_score: Math.min(
            100,
            Math.max(0, Math.round(finalEvaluation.overallScore || 0))
          ),
        });

      if (!insertError) {
        savedOnServer = true;
      }
    }

    return NextResponse.json({
      evaluation: finalEvaluation,
      savedOnServer,
    });
  } catch (error) {
    console.error("[/api/evaluate] Unexpected error:", error);
    return NextResponse.json(
      {
        errorEs:
          "Ocurrió un error inesperado al procesar tu respuesta. Intenta nuevamente.",
      },
      { status: 500 }
    );
  }
}
