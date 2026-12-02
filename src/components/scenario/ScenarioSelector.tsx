"use client";

import { useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Sparkles,
  Users,
} from "lucide-react";
import { DAILY_WORK_SCENARIOS, INTERVIEW_SCENARIOS } from "@/lib/scenarios";
import { PracticeMode, ScenarioDefinition } from "@/types";

interface ScenarioSelectorProps {
  onStartScenario: (params: {
    scenario: ScenarioDefinition;
    jobDescription: string;
  }) => void;
  isLoadingQuestions: boolean;
}

export function ScenarioSelector({
  onStartScenario,
  isLoadingQuestions,
}: ScenarioSelectorProps) {
  const [mode, setMode] = useState<PracticeMode>("interview");
  const [selectedId, setSelectedId] = useState<string>("virtual_assistant");
  const [showJdBox, setShowJdBox] = useState(false);
  const [jobDescription, setJobDescription] = useState("");

  const scenarios =
    mode === "interview" ? INTERVIEW_SCENARIOS : DAILY_WORK_SCENARIOS;

  const currentScenario =
    scenarios.find((s) => s.id === selectedId) ?? scenarios[0];

  const handleModeSwitch = (newMode: PracticeMode) => {
    setMode(newMode);
    const defaultItem =
      newMode === "interview"
        ? INTERVIEW_SCENARIOS[0]
        : DAILY_WORK_SCENARIOS[0];
    setSelectedId(defaultItem.id);
    if (newMode === "daily_work") {
      setShowJdBox(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Selector de Modo Principal */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
        <button
          type="button"
          onClick={() => handleModeSwitch("interview")}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
            mode === "interview"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Briefcase className="h-4 w-4 shrink-0" />
          <span>Modo Entrevista</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeSwitch("daily_work")}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
            mode === "daily_work"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Users className="h-4 w-4 shrink-0" />
          <span>Ya tengo el trabajo</span>
        </button>
      </div>

      {/* Encabezado contextual */}
      <div>
        <h2 className="text-lg font-extrabold text-slate-900">
          {mode === "interview"
            ? "¿Para qué puesto remoto quieres practicar?"
            : "Simula reuniones reales con tu equipo en EE. UU."}
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          {mode === "interview"
            ? "3 preguntas reales en inglés. Habla a tu ritmo y recibe correcciones claras en español."
            : "Pierde el miedo a hablar en el daily standup, pedir aclaraciones o dar reportes."}
        </p>
      </div>

      {/* Lista de Escenarios */}
      <div className="space-y-2.5">
        {scenarios.map((scenario) => {
          const isSelected = currentScenario.id === scenario.id;
          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => setSelectedId(scenario.id)}
              className={`w-full rounded-2xl border p-3.5 text-left transition ${
                isSelected
                  ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/15"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {scenario.titleEs}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {scenario.badgeEs}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {scenario.descriptionEs}
                  </p>
                </div>
                <CheckCircle2
                  className={`h-5 w-5 shrink-0 transition ${
                    isSelected ? "text-indigo-600" : "text-slate-200"
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Campo opcional de Vacante Real (solo Modo Entrevista) */}
      {mode === "interview" && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5">
          <button
            type="button"
            onClick={() => setShowJdBox((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <FileText className="h-4 w-4 text-indigo-600" />
              <span>¿Tienes una vacante real? Pégala aquí (opcional)</span>
            </span>
            {showJdBox ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {showJdBox && (
            <div className="mt-3 space-y-2">
              <textarea
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Pega aquí los requisitos o descripción en inglés de LinkedIn, Upwork, Wellfound, etc. La IA adaptará las 3 preguntas al puesto..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              <p className="text-[11px] text-slate-500">
                Si lo dejas vacío, usaremos las 3 preguntas más frecuentes de{" "}
                <strong className="font-semibold text-slate-700">
                  {currentScenario.roleEn}
                </strong>
                .
              </p>
            </div>
          )}
        </div>
      )}

      {/* CTA Iniciar Práctica */}
      <button
        type="button"
        disabled={isLoadingQuestions}
        onClick={() =>
          onStartScenario({
            scenario: currentScenario,
            jobDescription: mode === "interview" ? jobDescription.trim() : "",
          })
        }
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Sparkles className="h-4 w-4" />
        <span>
          {isLoadingQuestions
            ? "Preparando tus 3 preguntas..."
            : `Empezar simulación (${currentScenario.titleEs})`}
        </span>
      </button>
    </div>
  );
}
