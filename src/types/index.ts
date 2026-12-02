export type PracticeMode = "interview" | "daily_work";

export type InterviewRoleId =
  | "virtual_assistant"
  | "customer_support"
  | "sales"
  | "tech"
  | "general";

export type DailyWorkScenarioId =
  | "daily_standup"
  | "ask_clarification"
  | "give_report";

export type ScenarioId = InterviewRoleId | DailyWorkScenarioId;

export interface PracticeQuestion {
  id: string;
  englishPrompt: string;
  spanishHint: string;
  tipInSpanish: string;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  mode: PracticeMode;
  titleEs: string;
  roleEn: string;
  descriptionEs: string;
  badgeEs: string;
  defaultQuestions: PracticeQuestion[];
}

export interface MistakeItem {
  whatYouSaid: string;
  explanationInSpanish: string;
  betterEnglish: string;
}

export interface KeyPhraseSuggestion {
  english: string;
  spanishMeaning: string;
}

export interface EvaluationResult {
  transcript: string;
  overallScore: number;
  scores: {
    clarity: number;
    naturalness: number;
    professionalVocabulary: number;
  };
  positiveNoteInSpanish: string;
  topMistakes: MistakeItem[];
  improvedResponse: string;
  improvedResponseNoteEs: string;
  keyPhrases: KeyPhraseSuggestion[];
  isDemoFallback?: boolean;
  apiFallbackReasonEs?: string;
}

export interface SavedPhrase {
  id: string;
  english: string;
  spanishMeaning: string;
  contextTag: string;
  createdAt: string;
}

export interface PracticeAttempt {
  id: string;
  sessionId: string;
  createdAt: string;
  mode: PracticeMode;
  scenarioId: ScenarioId;
  scenarioTitle: string;
  questionIndex: number;
  question: PracticeQuestion;
  evaluation: EvaluationResult;
}

export interface UsageState {
  plan: "free" | "pro_simulated";
  diagnosticUsed: number;
  diagnosticLimit: number;
  dailyDate: string;
  dailyUsed: number;
  dailyLimit: number;
  weekStartDate: string;
  weeklyUsed: number;
  weeklyLimit: number;
  totalEvaluated: number;
}
