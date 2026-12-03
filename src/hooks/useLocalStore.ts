"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { PracticeAttempt, SavedPhrase, UsageState } from "@/types";
import {
  checkCanEvaluate,
  createInitialUsageState,
  normalizeUsageWindows,
  QuotaCheckResult,
  recordEvaluationUsage,
} from "@/lib/usage";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

const ATTEMPTS_KEY = "remotospeak_attempts_v1";
const PHRASES_KEY = "remotospeak_phrases_v1";
const USAGE_KEY = "remotospeak_usage_v1";
const SYNC_EVENT = "remotospeak-store-updated";

const FREE_DIAGNOSTIC_LIMIT = Number(
  process.env.NEXT_PUBLIC_FREE_DIAGNOSTIC_QUESTIONS || 3
);

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useLocalStore() {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [attempts, setAttempts] = useState<PracticeAttempt[]>([]);
  const [savedPhrases, setSavedPhrases] = useState<SavedPhrase[]>([]);
  const [usage, setUsage] = useState<UsageState>(() => createInitialUsageState());

  const { isConfigured: isSupabaseConfigured } = getSupabasePublicConfig();

  const loadLocalOnly = useCallback(() => {
    if (typeof window === "undefined") return;

    const storedAttempts = safeParse<PracticeAttempt[]>(
      window.localStorage.getItem(ATTEMPTS_KEY),
      []
    );
    const storedPhrases = safeParse<SavedPhrase[]>(
      window.localStorage.getItem(PHRASES_KEY),
      []
    );
    const rawUsage = safeParse<UsageState>(
      window.localStorage.getItem(USAGE_KEY),
      createInitialUsageState()
    );

    setAttempts(storedAttempts);
    setSavedPhrases(storedPhrases);
    setUsage(normalizeUsageWindows(rawUsage));
    setHydrated(true);
  }, []);

  const loadCloudData = useCallback(
    async (activeUser: User) => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        loadLocalOnly();
        return;
      }

      const [profileRes, attemptsRes, phrasesRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("id", activeUser.id)
          .maybeSingle(),
        supabase
          .from("practice_attempts")
          .select("*")
          .eq("user_id", activeUser.id)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("saved_phrases")
          .select("*")
          .eq("user_id", activeUser.id)
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

      if (profileRes.data) {
        const p = profileRes.data;
        const mappedUsage = normalizeUsageWindows({
          plan: p.plan === "pro" ? "pro_simulated" : "free",
          diagnosticUsed: Number(p.diagnostic_used || 0),
          diagnosticLimit: FREE_DIAGNOSTIC_LIMIT,
          dailyDate: String(p.daily_date || ""),
          dailyUsed: Number(p.daily_used || 0),
          dailyLimit: p.plan === "pro" ? 15 : FREE_DIAGNOSTIC_LIMIT,
          weekStartDate: String(p.week_start_date || ""),
          weeklyUsed: Number(p.weekly_used || 0),
          weeklyLimit: p.plan === "pro" ? 75 : FREE_DIAGNOSTIC_LIMIT,
          totalEvaluated: Number(p.total_evaluated || 0),
        });
        setUsage(mappedUsage);
      } else {
        setUsage(createInitialUsageState());
      }

      if (attemptsRes.data) {
        const mappedAttempts: PracticeAttempt[] = attemptsRes.data.map(
          (row) => ({
            id: String(row.id),
            sessionId: String(row.session_id),
            createdAt: String(row.created_at),
            mode: row.mode,
            scenarioId: row.scenario_id,
            scenarioTitle: String(row.scenario_title),
            questionIndex: Number(row.question_index || 1),
            question: row.question,
            evaluation: row.evaluation,
          })
        );
        setAttempts(mappedAttempts);
      }

      if (phrasesRes.data) {
        const mappedPhrases: SavedPhrase[] = phrasesRes.data.map((row) => ({
          id: String(row.id),
          english: String(row.english),
          spanishMeaning: String(row.spanish_meaning),
          contextTag: String(row.context_tag),
          createdAt: String(row.created_at),
        }));
        setSavedPhrases(mappedPhrases);
      }

      setHydrated(true);
    },
    [loadLocalOnly]
  );

  const refreshStore = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setUser(null);
      loadLocalOnly();
      return;
    }

    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();

    setUser(currentUser);
    if (currentUser) {
      await loadCloudData(currentUser);
    } else {
      loadLocalOnly();
    }
  }, [loadCloudData, loadLocalOnly]);

  useEffect(() => {
    refreshStore();

    const supabase = createSupabaseBrowserClient();
    const authSubscription = supabase?.auth.onAuthStateChange(
      (_event, session) => {
        const sessionUser = session?.user ?? null;
        setUser(sessionUser);
        if (sessionUser) {
          loadCloudData(sessionUser);
        } else {
          loadLocalOnly();
        }
      }
    );

    const handleSync = () => {
      refreshStore();
    };
    window.addEventListener(SYNC_EVENT, handleSync);
    window.addEventListener("storage", handleSync);

    return () => {
      authSubscription?.data.subscription.unsubscribe();
      window.removeEventListener(SYNC_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [loadCloudData, loadLocalOnly, refreshStore]);

  const notifySync = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(SYNC_EVENT));
    }
  };

  const addAttempt = useCallback(
    (attempt: PracticeAttempt, options?: { savedOnServer?: boolean }) => {
      if (user && isSupabaseConfigured) {
        // El servidor (/api/evaluate) ya insertó el intento y descontó la cuota de forma segura;
        // actualizamos el estado optimista y sincronizamos con Supabase.
        setAttempts((prev) => [attempt, ...prev].slice(0, 50));
        setUsage((prev) => recordEvaluationUsage(prev));
        if (options?.savedOnServer) {
          notifySync();
        }
        return;
      }

      if (typeof window === "undefined") return;
      const currentAttempts = safeParse<PracticeAttempt[]>(
        window.localStorage.getItem(ATTEMPTS_KEY),
        []
      );
      const updatedAttempts = [attempt, ...currentAttempts].slice(0, 50);
      window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(updatedAttempts));

      const currentUsage = safeParse<UsageState>(
        window.localStorage.getItem(USAGE_KEY),
        createInitialUsageState()
      );
      const updatedUsage = recordEvaluationUsage(currentUsage);
      window.localStorage.setItem(USAGE_KEY, JSON.stringify(updatedUsage));

      setAttempts(updatedAttempts);
      setUsage(updatedUsage);
      notifySync();
    },
    [isSupabaseConfigured, user]
  );

  const toggleSavePhrase = useCallback(
    async (phrase: {
      english: string;
      spanishMeaning: string;
      contextTag: string;
    }) => {
      const normalizedTarget = phrase.english.trim().toLowerCase();
      const existing = savedPhrases.find(
        (item) => item.english.trim().toLowerCase() === normalizedTarget
      );

      const supabase = createSupabaseBrowserClient();
      if (user && supabase) {
        if (existing) {
          setSavedPhrases((prev) => prev.filter((p) => p.id !== existing.id));
          await supabase
            .from("saved_phrases")
            .delete()
            .eq("id", existing.id)
            .eq("user_id", user.id);
          notifySync();
          return false;
        } else {
          const optimistic: SavedPhrase = {
            id: `temp-${Date.now()}`,
            english: phrase.english.trim(),
            spanishMeaning: phrase.spanishMeaning.trim(),
            contextTag: phrase.contextTag,
            createdAt: new Date().toISOString(),
          };
          setSavedPhrases((prev) => [optimistic, ...prev]);

          await supabase.from("saved_phrases").insert({
            user_id: user.id,
            english: phrase.english.trim(),
            spanish_meaning: phrase.spanishMeaning.trim(),
            context_tag: phrase.contextTag,
          });
          notifySync();
          return true;
        }
      }

      if (typeof window === "undefined") return false;
      const currentPhrases = safeParse<SavedPhrase[]>(
        window.localStorage.getItem(PHRASES_KEY),
        []
      );

      let updated: SavedPhrase[];
      if (existing) {
        updated = currentPhrases.filter(
          (item) => item.english.trim().toLowerCase() !== normalizedTarget
        );
      } else {
        const newItem: SavedPhrase = {
          id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          english: phrase.english.trim(),
          spanishMeaning: phrase.spanishMeaning.trim(),
          contextTag: phrase.contextTag,
          createdAt: new Date().toISOString(),
        };
        updated = [newItem, ...currentPhrases];
      }

      window.localStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
      setSavedPhrases(updated);
      notifySync();
      return !existing;
    },
    [savedPhrases, user]
  );

  const removePhrase = useCallback(
    async (id: string) => {
      const supabase = createSupabaseBrowserClient();
      if (user && supabase) {
        setSavedPhrases((prev) => prev.filter((p) => p.id !== id));
        await supabase
          .from("saved_phrases")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);
        notifySync();
        return;
      }

      if (typeof window === "undefined") return;
      const currentPhrases = safeParse<SavedPhrase[]>(
        window.localStorage.getItem(PHRASES_KEY),
        []
      );
      const updated = currentPhrases.filter((p) => p.id !== id);
      window.localStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
      setSavedPhrases(updated);
      notifySync();
    },
    [user]
  );

  const isPhraseSaved = useCallback(
    (english: string) => {
      return savedPhrases.some(
        (item) =>
          item.english.trim().toLowerCase() === english.trim().toLowerCase()
      );
    },
    [savedPhrases]
  );

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    loadLocalOnly();
    notifySync();
  }, [loadLocalOnly]);

  const activateSimulatedPro = useCallback(
    async (planKind: "pass_7d" | "pro_monthly" = "pro_monthly") => {
      if (user && isSupabaseConfigured) {
        try {
          const res = await fetch("/api/checkout/sandbox", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ planKind }),
          });
          if (res.ok) {
            setUsage((prev) =>
              normalizeUsageWindows({
                ...prev,
                plan: "pro_simulated",
              })
            );
            notifySync();
            return true;
          }
        } catch {
          // continúa al respaldo local si falla red
        }
      }

      if (typeof window === "undefined") return false;
      const currentUsage = safeParse<UsageState>(
        window.localStorage.getItem(USAGE_KEY),
        createInitialUsageState()
      );
      const updated = normalizeUsageWindows({
        ...currentUsage,
        plan: "pro_simulated",
      });
      window.localStorage.setItem(USAGE_KEY, JSON.stringify(updated));
      setUsage(updated);
      notifySync();
      return true;
    },
    [isSupabaseConfigured, user]
  );

  const resetFreeDiagnostic = useCallback(() => {
    if (typeof window === "undefined") return;
    const fresh = createInitialUsageState();
    window.localStorage.setItem(USAGE_KEY, JSON.stringify(fresh));
    if (!user) {
      setUsage(fresh);
    }
    notifySync();
  }, [user]);

  const quotaCheck: QuotaCheckResult = checkCanEvaluate(usage);

  return {
    hydrated,
    user,
    isSupabaseConfigured,
    isCloudActive: Boolean(isSupabaseConfigured && user),
    attempts,
    savedPhrases,
    usage,
    quotaCheck,
    addAttempt,
    toggleSavePhrase,
    removePhrase,
    isPhraseSaved,
    signOut,
    activateSimulatedPro,
    resetFreeDiagnostic,
  };
}
