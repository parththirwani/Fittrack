'use client';

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type {
  WorkoutTemplate,
  DiaryEntry,
  ExerciseTemplate,
  WorkoutInstance,
  SetEntry,
  UserSettings,
} from '@/types';
import * as db from '@/db';
import { generateId, toDateString, cloneTemplateToInstance } from '@/lib/utils';

interface FitTrackState {
  templates: WorkoutTemplate[];
  diaryEntries: Map<string, DiaryEntry>;
  settings: UserSettings | null;
  selectedDate: string;
  isLoading: boolean;
  error: string | null;

  initialize: () => Promise<void>;

  // Templates
  addTemplate: (template: Omit<WorkoutTemplate, 'id' | 'createdAt' | 'updatedAt'>) => Promise<WorkoutTemplate>;
  updateTemplate: (id: string, updates: Partial<WorkoutTemplate>) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
  addExerciseToTemplate: (templateId: string, exercise: Omit<ExerciseTemplate, 'id'>) => Promise<void>;
  removeExerciseFromTemplate: (templateId: string, exerciseId: string) => Promise<void>;
  updateExerciseInTemplate: (templateId: string, exerciseId: string, updates: Partial<ExerciseTemplate>) => Promise<void>;

  // Settings
  updateSettings: (updates: Partial<UserSettings>) => Promise<void>;

  // Diary
  setSelectedDate: (date: string) => void;
  ensureDiaryEntry: (date: string) => Promise<DiaryEntry>;
  updateDiaryEntry: (date: string, updates: Partial<Omit<DiaryEntry, 'date' | 'id'>>) => Promise<void>;
  addWorkoutToDay: (date: string, templateId: string) => Promise<WorkoutInstance>;
  removeWorkoutFromDay: (date: string, workoutInstanceId: string) => Promise<void>;

  // Sets
  updateSet: (date: string, workoutId: string, exerciseId: string, setId: string, updates: Partial<SetEntry>) => Promise<void>;
  addSet: (date: string, workoutId: string, exerciseId: string) => Promise<void>;
  removeSet: (date: string, workoutId: string, exerciseId: string, setId: string) => Promise<void>;
  toggleSetComplete: (date: string, workoutId: string, exerciseId: string, setId: string) => Promise<void>;
}

export const useFitTrackStore = create<FitTrackState>()(
  devtools(
    (set, get) => ({
      templates: [],
      diaryEntries: new Map(),
      settings: null,
      selectedDate: toDateString(),
      isLoading: false,
      error: null,

      initialize: async () => {
        set({ isLoading: true });
        try {
          const [templates, entries, settings] = await Promise.all([
            db.getAllTemplates(),
            db.getAllDiaryEntries(),
            db.getSettings(),
          ]);
          const diaryMap = new Map(entries.map((e) => [e.date, e]));
          set({ templates, diaryEntries: diaryMap, settings: settings ?? null, isLoading: false });
        } catch (err) {
          set({ error: String(err), isLoading: false });
        }
      },

      // ── Settings ───────────────────────────────────────────────────────────

      updateSettings: async (updates) => {
        const existing = get().settings ?? { updatedAt: new Date().toISOString() };
        const updated: UserSettings = { ...existing, ...updates, updatedAt: new Date().toISOString() };
        await db.saveSettings(updated);
        set({ settings: updated });
      },

      // ── Templates ──────────────────────────────────────────────────────────

      addTemplate: async (data) => {
        const now = new Date().toISOString();
        const template: WorkoutTemplate = { ...data, id: generateId(), createdAt: now, updatedAt: now };
        await db.saveTemplate(template);
        set((s) => ({ templates: [...s.templates, template] }));
        return template;
      },

      updateTemplate: async (id, updates) => {
        const existing = get().templates.find((t) => t.id === id);
        if (!existing) return;
        const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
        await db.saveTemplate(updated);
        set((s) => ({ templates: s.templates.map((t) => (t.id === id ? updated : t)) }));
      },

      deleteTemplate: async (id) => {
        await db.deleteTemplate(id);
        set((s) => ({ templates: s.templates.filter((t) => t.id !== id) }));
      },

      addExerciseToTemplate: async (templateId, exerciseData) => {
        const exercise: ExerciseTemplate = { ...exerciseData, id: generateId() };
        const tpl = get().templates.find((t) => t.id === templateId);
        if (!tpl) return;
        const updated = { ...tpl, exercises: [...tpl.exercises, exercise], updatedAt: new Date().toISOString() };
        await db.saveTemplate(updated);
        set((s) => ({ templates: s.templates.map((t) => (t.id === templateId ? updated : t)) }));
      },

      removeExerciseFromTemplate: async (templateId, exerciseId) => {
        const tpl = get().templates.find((t) => t.id === templateId);
        if (!tpl) return;
        const updated = { ...tpl, exercises: tpl.exercises.filter((e) => e.id !== exerciseId), updatedAt: new Date().toISOString() };
        await db.saveTemplate(updated);
        set((s) => ({ templates: s.templates.map((t) => (t.id === templateId ? updated : t)) }));
      },

      updateExerciseInTemplate: async (templateId, exerciseId, updates) => {
        const tpl = get().templates.find((t) => t.id === templateId);
        if (!tpl) return;
        const updated = { ...tpl, exercises: tpl.exercises.map((e) => e.id === exerciseId ? { ...e, ...updates } : e), updatedAt: new Date().toISOString() };
        await db.saveTemplate(updated);
        set((s) => ({ templates: s.templates.map((t) => (t.id === templateId ? updated : t)) }));
      },

      // ── Diary ──────────────────────────────────────────────────────────────

      setSelectedDate: (date) => set({ selectedDate: date }),

      ensureDiaryEntry: async (date) => {
        const existing = get().diaryEntries.get(date);
        if (existing) return existing;
        const now = new Date().toISOString();
        const entry: DiaryEntry = { id: generateId(), date, workouts: [], createdAt: now, updatedAt: now };
        await db.saveDiaryEntry(entry);
        set((s) => {
          const next = new Map(s.diaryEntries);
          next.set(date, entry);
          return { diaryEntries: next };
        });
        return entry;
      },

      updateDiaryEntry: async (date, updates) => {
        const entry = await get().ensureDiaryEntry(date);
        const updated: DiaryEntry = { ...entry, ...updates, updatedAt: new Date().toISOString() };
        await db.saveDiaryEntry(updated);
        set((s) => {
          const next = new Map(s.diaryEntries);
          next.set(date, updated);
          return { diaryEntries: next };
        });
      },

      addWorkoutToDay: async (date, templateId) => {
        const template = get().templates.find((t) => t.id === templateId);
        if (!template) throw new Error('Template not found');
        const instance = cloneTemplateToInstance(template);
        const entry = await get().ensureDiaryEntry(date);
        const updated: DiaryEntry = { ...entry, workouts: [...entry.workouts, instance], updatedAt: new Date().toISOString() };
        await db.saveDiaryEntry(updated);
        set((s) => {
          const next = new Map(s.diaryEntries);
          next.set(date, updated);
          return { diaryEntries: next };
        });
        return instance;
      },

      removeWorkoutFromDay: async (date, workoutInstanceId) => {
        const entry = get().diaryEntries.get(date);
        if (!entry) return;
        const updated: DiaryEntry = { ...entry, workouts: entry.workouts.filter((w) => w.id !== workoutInstanceId), updatedAt: new Date().toISOString() };
        await db.saveDiaryEntry(updated);
        set((s) => {
          const next = new Map(s.diaryEntries);
          next.set(date, updated);
          return { diaryEntries: next };
        });
      },

      // ── Sets ───────────────────────────────────────────────────────────────

      updateSet: async (date, workoutId, exerciseId, setId, updates) => {
        const entry = get().diaryEntries.get(date);
        if (!entry) return;
        const updated: DiaryEntry = {
          ...entry,
          workouts: entry.workouts.map((w) =>
            w.id !== workoutId ? w : {
              ...w,
              exercises: w.exercises.map((ex) =>
                ex.id !== exerciseId ? ex : {
                  ...ex,
                  sets: ex.sets.map((s) => s.id !== setId ? s : { ...s, ...updates }),
                }
              ),
            }
          ),
          updatedAt: new Date().toISOString(),
        };
        await db.saveDiaryEntry(updated);
        set((s) => {
          const next = new Map(s.diaryEntries);
          next.set(date, updated);
          return { diaryEntries: next };
        });
      },

      addSet: async (date, workoutId, exerciseId) => {
        const entry = get().diaryEntries.get(date);
        if (!entry) return;
        const exercise = entry.workouts.find((w) => w.id === workoutId)?.exercises.find((ex) => ex.id === exerciseId);
        if (!exercise) return;
        const lastSet = exercise.sets[exercise.sets.length - 1];
        const newSet: SetEntry = { id: generateId(), reps: lastSet?.reps ?? 8, weight: lastSet?.weight ?? 0, completed: false };
        const updated: DiaryEntry = {
          ...entry,
          workouts: entry.workouts.map((w) =>
            w.id !== workoutId ? w : {
              ...w,
              exercises: w.exercises.map((ex) =>
                ex.id !== exerciseId ? ex : { ...ex, sets: [...ex.sets, newSet] }
              ),
            }
          ),
          updatedAt: new Date().toISOString(),
        };
        await db.saveDiaryEntry(updated);
        set((s) => {
          const next = new Map(s.diaryEntries);
          next.set(date, updated);
          return { diaryEntries: next };
        });
      },

      removeSet: async (date, workoutId, exerciseId, setId) => {
        const entry = get().diaryEntries.get(date);
        if (!entry) return;
        const updated: DiaryEntry = {
          ...entry,
          workouts: entry.workouts.map((w) =>
            w.id !== workoutId ? w : {
              ...w,
              exercises: w.exercises.map((ex) =>
                ex.id !== exerciseId ? ex : {
                  ...ex,
                  sets: ex.sets.filter((s) => s.id !== setId),
                }
              ),
            }
          ),
          updatedAt: new Date().toISOString(),
        };
        await db.saveDiaryEntry(updated);
        // BUG FIX: was 'diaryEntre' (typo) in original
        set((s) => {
          const next = new Map(s.diaryEntries);
          next.set(date, updated);
          return { diaryEntries: next };
        });
      },

      toggleSetComplete: async (date, workoutId, exerciseId, setId) => {
        const entry = get().diaryEntries.get(date);
        if (!entry) return;
        const set_ = entry.workouts
          .find((w) => w.id === workoutId)
          ?.exercises.find((ex) => ex.id === exerciseId)
          ?.sets.find((s) => s.id === setId);
        if (!set_) return;
        get().updateSet(date, workoutId, exerciseId, setId, { completed: !set_.completed });
      },
    }),
    { name: 'FitTrack' }
  )
);
