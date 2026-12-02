import { UsageState } from "@/types";

const FREE_DIAGNOSTIC_LIMIT = Number(
  process.env.NEXT_PUBLIC_FREE_DIAGNOSTIC_QUESTIONS || 3
);
const FREE_DAILY_LIMIT = Number(
  process.env.NEXT_PUBLIC_DAILY_FREE_LIMIT || 3
);

// Límites de uso justo en Plan Pro (protección de costos de API de voz/LLM)
const PRO_DAILY_FAIR_LIMIT = 15;
const PRO_WEEKLY_FAIR_LIMIT = 75;

export function getTodayIsoDate(): string {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

export function getStartOfWeekIsoDate(): string {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  return monday.toISOString().slice(0, 10);
}

export function createInitialUsageState(): UsageState {
  return {
    plan: "free",
    diagnosticUsed: 0,
    diagnosticLimit: FREE_DIAGNOSTIC_LIMIT,
    dailyDate: getTodayIsoDate(),
    dailyUsed: 0,
    dailyLimit: FREE_DAILY_LIMIT,
    weekStartDate: getStartOfWeekIsoDate(),
    weeklyUsed: 0,
    weeklyLimit: FREE_DIAGNOSTIC_LIMIT,
    totalEvaluated: 0,
  };
}

export function normalizeUsageWindows(state: UsageState): UsageState {
  const today = getTodayIsoDate();
  const weekStart = getStartOfWeekIsoDate();

  let updated = { ...state };

  if (updated.dailyDate !== today) {
    updated.dailyDate = today;
    updated.dailyUsed = 0;
  }

  if (updated.weekStartDate !== weekStart) {
    updated.weekStartDate = weekStart;
    updated.weeklyUsed = 0;
  }

  if (updated.plan === "pro_simulated") {
    updated.dailyLimit = PRO_DAILY_FAIR_LIMIT;
    updated.weeklyLimit = PRO_WEEKLY_FAIR_LIMIT;
  } else {
    updated.diagnosticLimit = FREE_DIAGNOSTIC_LIMIT;
    updated.dailyLimit = FREE_DAILY_LIMIT;
    updated.weeklyLimit = FREE_DIAGNOSTIC_LIMIT;
  }

  return updated;
}

export interface QuotaCheckResult {
  allowed: boolean;
  reason?: "diagnostic_completed" | "daily_limit_reached" | "weekly_limit_reached";
  remainingDiagnostic: number;
  remainingToday: number;
}

export function checkCanEvaluate(rawState: UsageState): QuotaCheckResult {
  const state = normalizeUsageWindows(rawState);

  if (state.plan === "free") {
    const remainingDiagnostic = Math.max(
      0,
      state.diagnosticLimit - state.diagnosticUsed
    );
    if (remainingDiagnostic <= 0) {
      return {
        allowed: false,
        reason: "diagnostic_completed",
        remainingDiagnostic: 0,
        remainingToday: 0,
      };
    }
    return {
      allowed: true,
      remainingDiagnostic,
      remainingToday: remainingDiagnostic,
    };
  }

  // Plan Pro (con política de uso justo diario/semanal para cuidar costos de API)
  const remainingToday = Math.max(0, state.dailyLimit - state.dailyUsed);
  const remainingWeek = Math.max(0, state.weeklyLimit - state.weeklyUsed);

  if (remainingToday <= 0) {
    return {
      allowed: false,
      reason: "daily_limit_reached",
      remainingDiagnostic: 0,
      remainingToday: 0,
    };
  }

  if (remainingWeek <= 0) {
    return {
      allowed: false,
      reason: "weekly_limit_reached",
      remainingDiagnostic: 0,
      remainingToday: 0,
    };
  }

  return {
    allowed: true,
    remainingDiagnostic: 0,
    remainingToday: Math.min(remainingToday, remainingWeek),
  };
}

export function recordEvaluationUsage(rawState: UsageState): UsageState {
  const state = normalizeUsageWindows(rawState);
  return {
    ...state,
    diagnosticUsed:
      state.plan === "free"
        ? Math.min(state.diagnosticLimit, state.diagnosticUsed + 1)
        : state.diagnosticUsed,
    dailyUsed: state.dailyUsed + 1,
    weeklyUsed: state.weeklyUsed + 1,
    totalEvaluated: state.totalEvaluated + 1,
  };
}
