"use client";

import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";

export type ModuleSlug =
  "vectors" | "transformations" | "elimination" | "rank" | "span";

export interface ModuleProgress {
  attempts: number;
  correct: number;
  completedChecks: string[];
  missedConcepts: string[];
}

interface LabState {
  reducedMotion: boolean;
  snapToGrid: boolean;
  progress: Record<ModuleSlug, ModuleProgress>;
  setReducedMotion: (value: boolean) => void;
  setSnapToGrid: (value: boolean) => void;
  recordAttempt: (
    module: ModuleSlug,
    concept: string,
    correct: boolean,
    checkId?: string,
  ) => void;
  resetProgress: () => void;
}

const emptyProgress = (): Record<ModuleSlug, ModuleProgress> => ({
  vectors: { attempts: 0, correct: 0, completedChecks: [], missedConcepts: [] },
  transformations: {
    attempts: 0,
    correct: 0,
    completedChecks: [],
    missedConcepts: [],
  },
  elimination: {
    attempts: 0,
    correct: 0,
    completedChecks: [],
    missedConcepts: [],
  },
  rank: { attempts: 0, correct: 0, completedChecks: [], missedConcepts: [] },
  span: { attempts: 0, correct: 0, completedChecks: [], missedConcepts: [] },
});

const MODULE_SLUGS: readonly ModuleSlug[] = [
  "vectors",
  "transformations",
  "elimination",
  "rank",
  "span",
];

function sanitizeStringList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(value.filter((item): item is string => typeof item === "string")),
  ).slice(0, limit);
}

function sanitizeCount(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}

function sanitizeProgress(value: unknown): Record<ModuleSlug, ModuleProgress> {
  const defaults = emptyProgress();
  if (!value || typeof value !== "object") return defaults;
  const record = value as Record<string, unknown>;
  for (const moduleSlug of MODULE_SLUGS) {
    const candidate = record[moduleSlug];
    if (!candidate || typeof candidate !== "object") continue;
    const progress = candidate as Record<string, unknown>;
    const attempts = sanitizeCount(progress.attempts);
    defaults[moduleSlug] = {
      attempts,
      correct: Math.min(attempts, sanitizeCount(progress.correct)),
      completedChecks: sanitizeStringList(progress.completedChecks, 24),
      missedConcepts: sanitizeStringList(progress.missedConcepts, 8),
    };
  }
  return defaults;
}

const recoveringStorage: StateStorage = {
  getItem(name) {
    const value = localStorage.getItem(name);
    if (value === null) return null;
    try {
      JSON.parse(value);
      return value;
    } catch {
      localStorage.removeItem(name);
      return null;
    }
  },
  setItem: (name, value) => localStorage.setItem(name, value),
  removeItem: (name) => localStorage.removeItem(name),
};

export const useLabStore = create<LabState>()(
  persist(
    (set) => ({
      reducedMotion: false,
      snapToGrid: true,
      progress: emptyProgress(),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setSnapToGrid: (snapToGrid) => set({ snapToGrid }),
      recordAttempt: (module, concept, correct, checkId) =>
        set((state) => {
          const current = state.progress[module];
          const completionId = checkId ?? concept;
          return {
            progress: {
              ...state.progress,
              [module]: {
                attempts: current.attempts + 1,
                correct: current.correct + (correct ? 1 : 0),
                completedChecks: correct
                  ? Array.from(
                      new Set([...current.completedChecks, completionId]),
                    ).slice(-24)
                  : current.completedChecks,
                missedConcepts: correct
                  ? current.missedConcepts.filter((item) => item !== concept)
                  : Array.from(
                      new Set([concept, ...current.missedConcepts]),
                    ).slice(0, 8),
              },
            },
          };
        }),
      resetProgress: () => set({ progress: emptyProgress() }),
    }),
    {
      name: "lavl:v1:learning",
      version: 1,
      storage: createJSONStorage(() => recoveringStorage),
      partialize: ({ reducedMotion, snapToGrid, progress }) => ({
        reducedMotion,
        snapToGrid,
        progress,
      }),
      merge: (persisted, current) => {
        const candidate =
          persisted && typeof persisted === "object"
            ? (persisted as Partial<LabState>)
            : {};
        return {
          ...current,
          reducedMotion:
            typeof candidate.reducedMotion === "boolean"
              ? candidate.reducedMotion
              : current.reducedMotion,
          snapToGrid:
            typeof candidate.snapToGrid === "boolean"
              ? candidate.snapToGrid
              : current.snapToGrid,
          progress: sanitizeProgress(candidate.progress),
        };
      },
    },
  ),
);
