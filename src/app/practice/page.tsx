"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Trophy,
  Volume2,
} from "lucide-react";
import { ScenarioSelector } from "@/components/scenario/ScenarioSelector";
import { PatientRecorder } from "@/components/recorder/PatientRecorder";
import { ScoreCard } from "@/components/feedback/ScoreCard";
import { MistakesList } from "@/components/feedback/MistakesList";
import { NativeRewriteCard } from "@/components/feedback/NativeRewriteCard";
import { ProUpgradeModal } from "@/components/paywall/ProUpgradeModal";
import { RecordedAudioPayload } from "@/hooks/useVoiceRecorder";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { useLocalStore } from "@/hooks/useLocalStore";
import { INTERVIEW_SCENARIOS } from "@/lib/scenarios";
import {
  EvaluationResult,
  PracticeAttempt,
  PracticeQuestion,
  ScenarioDefinition,
} from "@/types";

type PracticeStage = "select" | "question" | "feedback" | "summary";

export default function PracticePage() {
  const {
    hydrated,
    quotaCheck,
    addAttempt,
    activateSimulatedPro,
  } = useLocalStore();
  const { isPlaying, activeKey, playEnglishText, stopPlayback } =
    useAudioPlayer();

  const [stage, setStage] = useState<PracticeStage>("select");
  const [sessionId, setSessionId] = useState<string>("");
  const [scenario, setScenario] = useState<ScenarioDefinition>(
    INTERVIEW_SCENARIOS[0]
  );
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showSpanishSupport, setShowSpanishSupport] = useState(false);

  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [apiNoticeEs, setApiNoticeEs] = useState<string | null>(null);
  const [errorEs, setErrorEs] = useState<string | null>(null);
  const [requiresAuthPrompt, setRequiresAuthPrompt] = useState(false);

  const [currentEvaluation, setCurrentEvaluation] =
    useState<EvaluationResult | null>(null);
  const [lastUserAudioUrl, setLastUserAudioUrl] = useState<string | null>(null);
  const [lastUserAudioDuration, setLastUserAudioDuration] = useState<
    number | null
  >(null);
  const [sessionAttempts, setSessionAttempts] = useState<PracticeAttempt[]>([]);

  useEffect(() => {
    return () => {
      if (lastUserAudioUrl) {
        URL.revokeObjectURL(lastUserAudioUrl);
      }
    };
  }, [lastUserAudioUrl]);

  const currentQuestion = questions[currentIdx];

  const handleStartScenario = async ({
    scenario: chosenScenario,
    jobDescription,
  }: {
    scenario: ScenarioDefinition;
    jobDescription: string;
  }) => {
    setErrorEs(null);
    setApiNoticeEs(null);
    setScenario(chosenScenario);

    if (!quotaCheck.allowed) {
      return;
    }

    setIsLoadingQuestions(true);
    try {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: chosenScenario.id,
          jobDescription,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setErrorEs(data.errorEs || "No pudimos cargar las preguntas.");
        setIsLoadingQuestions(false);
        return;
      }

      if (data.noticeEs) {
        setApiNoticeEs(data.noticeEs);
      }

      const loadedQuestions: PracticeQuestion[] =
        data.questions && data.questions.length > 0
          ? data.questions
          : chosenScenario.defaultQuestions;

      setQuestions(loadedQuestions);
      setCurrentIdx(0);
      setSessionAttempts([]);
      setCurrentEvaluation(null);
      setShowSpanishSupport(false);
      setSessionId(`sess-${Date.now()}`);
      setStage("question");
    } catch {
      setQuestions(chosenScenario.defaultQuestions);
      setCurrentIdx(0);
      setSessionAttempts([]);
      setCurrentEvaluation(null);
      setSessionId(`sess-${Date.now()}`);
      setStage("question");
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const evaluateResponse = async (input: {
    audio?: RecordedAudioPayload;
    textAnswer?: string;
  }) => {
    if (!currentQuestion) return;
    stopPlayback();
    setErrorEs(null);
    setRequiresAuthPrompt(false);
    setIsEvaluating(true);

    try {
      const formData = new FormData();
      formData.append("questionPrompt", currentQuestion.englishPrompt);
      formData.append("spanishHint", currentQuestion.spanishHint);
      formData.append("tipInSpanish", currentQuestion.tipInSpanish);
      formData.append("questionId", currentQuestion.id);
      formData.append("questionIndex", String(currentIdx + 1));
      formData.append("sessionId", sessionId);
      formData.append("scenarioId", scenario.id);
      formData.append("scenarioTitle", scenario.titleEs);
      formData.append("mode", scenario.mode);

      if (input.audio) {
        const localUrl = URL.createObjectURL(input.audio.blob);
        setLastUserAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return localUrl;
        });
        setLastUserAudioDuration(input.audio.durationSec);

        const ext = input.audio.mimeType.includes("mp4") ? "m4a" : "webm";
        formData.append(
          "audio",
          input.audio.blob,
          `answer-${currentIdx + 1}.${ext}`
        );
      } else if (input.textAnswer) {
        setLastUserAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setLastUserAudioDuration(null);
        formData.append("textAnswer", input.textAnswer);
      }

      const response = await fetch("/api/evaluate", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok || !data.evaluation) {
        if (response.status === 401 && data.requiresAuth) {
          setRequiresAuthPrompt(true);
        }
        setErrorEs(
          data.errorEs ||
            "No pudimos evaluar tu respuesta. Intenta de nuevo en unos segundos."
        );
        setIsEvaluating(false);
        return;
      }

      const evaluation: EvaluationResult = data.evaluation;
      const attempt: PracticeAttempt = {
        id: `att-${Date.now()}`,
        sessionId,
        createdAt: new Date().toISOString(),
        mode: scenario.mode,
        scenarioId: scenario.id,
        scenarioTitle: scenario.titleEs,
        questionIndex: currentIdx + 1,
        question: currentQuestion,
        evaluation,
      };

      addAttempt(attempt, { savedOnServer: Boolean(data.savedOnServer) });
      setCurrentEvaluation(evaluation);
      setSessionAttempts((prev) => [...prev, attempt]);
      setStage("feedback");
    } catch {
      setErrorEs(
        "Error de red al enviar tu respuesta. Revisa tu conexión local e intenta nuevamente."
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleNextStep = () => {
    stopPlayback();
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1);
      setCurrentEvaluation(null);
      setShowSpanishSupport(false);
      setErrorEs(null);
      setStage("question");
    } else {
      setStage("summary");
    }
  };

  const handleRetrySameQuestion = () => {
    stopPlayback();
    setCurrentEvaluation(null);
    setErrorEs(null);
    setStage("question");
  };

  if (!hydrated) {
    return (
      <div className="space-y-4 py-6">
        <div className="h-12 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="h-44 animate-pulse rounded-3xl bg-slate-200/70" />
      </div>
    );
  }

  // ETAPA 1: Selector de Escenario
  if (stage === "select") {
    return (
      <div className="space-y-4">
        {!quotaCheck.allowed && (
          <ProUpgradeModal
            reason={quotaCheck.reason}
            onActivateDemoPro={activateSimulatedPro}
          />
        )}

        {errorEs && (
          <div className="space-y-2.5 rounded-2xl bg-rose-50 p-3.5 text-xs font-medium text-rose-900 ring-1 ring-rose-200">
            <p>{errorEs}</p>
            {requiresAuthPrompt && (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-700"
              >
                <span>Iniciar sesión con Google o correo</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}

        <ScenarioSelector
          onStartScenario={handleStartScenario}
          isLoadingQuestions={isLoadingQuestions}
        />
      </div>
    );
  }

  // ETAPA 2: Sala de Simulación con Grabador Paciente Manual
  if (stage === "question" && currentQuestion) {
    const promptAudioKey = `question-${currentQuestion.id}`;

    return (
      <div className="space-y-4">
        {/* Barra superior de sesión */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              setStage("select");
            }}
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Cambiar rol</span>
          </button>

          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700">
            Pregunta {currentIdx + 1} de {questions.length}
          </span>
        </div>

        {/* Barra visual de progreso */}
        <div className="grid grid-cols-3 gap-1.5">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className={`h-1.5 rounded-full transition ${
                idx <= currentIdx ? "bg-indigo-600" : "bg-slate-200"
              }`}
            />
          ))}
        </div>

        {apiNoticeEs && (
          <div className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-900 ring-1 ring-amber-200">
            {apiNoticeEs}
          </div>
        )}

        {/* Tarjeta de la Pregunta en Inglés */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600">
              {scenario.mode === "interview"
                ? `Entrevistador · ${scenario.roleEn}`
                : `Reunión Real · ${scenario.roleEn}`}
            </span>

            <button
              type="button"
              onClick={() =>
                playEnglishText(currentQuestion.englishPrompt, {
                  key: promptAudioKey,
                  preferBrowserOnly: true,
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>
                {isPlaying && activeKey === promptAudioKey
                  ? "Detener"
                  : "Escuchar"}
              </span>
            </button>
          </div>

          <p className="mt-3 text-base font-extrabold leading-snug text-slate-900">
            &ldquo;{currentQuestion.englishPrompt}&rdquo;
          </p>

          {/* Apoyo desplegable en español (traducción + estructura recomendada) */}
          <div className="mt-4 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowSpanishSupport((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              <HelpCircle className="h-4 w-4" />
              <span>
                {showSpanishSupport
                  ? "Ocultar ayuda en español"
                  : "Ver traducción y tip para responder"}
              </span>
            </button>

            {showSpanishSupport && (
              <div className="mt-2.5 space-y-2 rounded-2xl bg-slate-50 p-3 text-xs">
                <p className="text-slate-700">
                  <strong className="font-bold text-slate-900">
                    En español:{" "}
                  </strong>
                  {currentQuestion.spanishHint}
                </p>
                <div className="flex items-start gap-1.5 text-indigo-900">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <p>
                    <strong className="font-bold">Tip clave: </strong>
                    {currentQuestion.tipInSpanish}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {errorEs && (
          <div className="space-y-2.5 rounded-2xl bg-rose-50 p-3.5 text-xs font-medium text-rose-900 ring-1 ring-rose-200">
            <p>{errorEs}</p>
            {requiresAuthPrompt && (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-700"
              >
                <span>Iniciar sesión con Google o correo</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}

        {/* Control de Uso Freemium o Grabador Manual */}
        {!quotaCheck.allowed ? (
          <ProUpgradeModal
            reason={quotaCheck.reason}
            onActivateDemoPro={activateSimulatedPro}
          />
        ) : (
          <PatientRecorder
            isEvaluating={isEvaluating}
            onSubmitAudio={(audioPayload) =>
              evaluateResponse({ audio: audioPayload })
            }
            onSubmitText={(text) => evaluateResponse({ textAnswer: text })}
          />
        )}
      </div>
    );
  }

  // ETAPA 3: Panel de Feedback en Español + Audio Nativo
  if (stage === "feedback" && currentEvaluation && currentQuestion) {
    const isLastQuestion = currentIdx + 1 >= questions.length;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500">
            Feedback · Pregunta {currentIdx + 1} de {questions.length}
          </span>
          <button
            type="button"
            onClick={handleRetrySameQuestion}
            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Repetir respuesta</span>
          </button>
        </div>

        <ScoreCard
          evaluation={currentEvaluation}
          userRecordingUrl={lastUserAudioUrl}
          userRecordingDurationSec={lastUserAudioDuration}
        />

        <MistakesList mistakes={currentEvaluation.topMistakes} />

        <NativeRewriteCard
          evaluation={currentEvaluation}
          contextTag={scenario.titleEs}
        />

        {/* Navegación a la siguiente pregunta o resumen */}
        <div className="pt-1">
          <button
            type="button"
            onClick={handleNextStep}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-4 text-sm font-extrabold text-white shadow-md transition hover:bg-slate-800"
          >
            <span>
              {isLastQuestion
                ? "Ver resumen de mi diagnóstico"
                : `Pasar a la pregunta ${currentIdx + 2} de ${questions.length}`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // ETAPA 4: Resumen de Sesión / Diagnóstico Completado
  const averageScore =
    sessionAttempts.length > 0
      ? Math.round(
          sessionAttempts.reduce(
            (acc, item) => acc + item.evaluation.overallScore,
            0
          ) / sessionAttempts.length
        )
      : 0;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-900 p-6 text-center text-white shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
          <Trophy className="h-7 w-7" />
        </div>
        <h2 className="mt-3 text-xl font-black">
          ¡Sesión completada en {scenario.titleEs}!
        </h2>
        <p className="mt-1 text-xs text-indigo-200">
          Respondiste {sessionAttempts.length} situaciones reales en inglés.
        </p>

        <div className="mt-4 inline-flex items-baseline gap-1 rounded-2xl bg-white/10 px-5 py-2.5">
          <span className="text-3xl font-black text-white">{averageScore}</span>
          <span className="text-xs font-semibold text-indigo-200">
            / 100 promedio
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href="/history"
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100"
        >
          <BookmarkCheck className="h-4 w-4" />
          <span>Ver frases guardadas</span>
        </Link>

        <button
          type="button"
          onClick={() => setStage("select")}
          className="flex items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-3.5 text-xs font-extrabold text-white transition hover:bg-indigo-700"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Otro escenario</span>
        </button>
      </div>

      {!quotaCheck.allowed && (
        <ProUpgradeModal
          reason={quotaCheck.reason}
          onActivateDemoPro={activateSimulatedPro}
        />
      )}
    </div>
  );
}
