// ─── TEMPLATE MODELS ───────────────────────────────────────────────────────────

export interface SetTemplate {
  reps: number;
  weight: number; // kg
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  defaultSets: SetTemplate[];
  muscleGroup?: string;
  notes?: string;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: ExerciseTemplate[];
  createdAt: string;
  updatedAt: string;
  color?: string;
  emoji?: string;
}

// ─── INSTANCE MODELS ──────────────────────────────────────────────────────────

export interface SetEntry {
  id: string;
  reps: number;
  weight: number;
  completed: boolean;
  rpe?: number;
}

export interface ExerciseInstance {
  id: string;
  templateId: string;
  name: string;
  sets: SetEntry[];
  notes?: string;
}

export interface WorkoutInstance {
  id: string;
  templateId: string;
  name: string;
  exercises: ExerciseInstance[];
  startedAt?: string;
  completedAt?: string;
  durationMinutes?: number;
}

// ─── DIARY ENTRY ────────────────────────────────────────────────────────────

export interface DiaryEntry {
  id: string;
  date: string;
  steps?: number;
  sleepHours?: number;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  workouts: WorkoutInstance[];
  notes?: string;
  mood?: 1 | 2 | 3 | 4 | 5;
  bodyWeight?: number;
  createdAt: string;
  updatedAt: string;
}

// ─── USER SETTINGS ────────────────────────────────────────────────────────────

export interface UserSettings {
  goalWeight?: number; // kg
  updatedAt: string;
}

// ─── ANALYTICS / COMPUTED ────────────────────────────────────────────────────

export interface ExerciseDataPoint {
  date: string;
  volume: number;
  topSetWeight: number;
  estimated1RM: number;
  totalReps: number;
  totalSets: number;
}

export interface ExerciseProgress {
  exerciseName: string;
  templateId: string;
  dataPoints: ExerciseDataPoint[];
  trend: 'improving' | 'plateauing' | 'declining' | 'insufficient_data';
}

export interface DailyStats {
  date: string;
  steps: number;
  sleepHours: number;
  workoutCount: number;
  totalVolume: number;
  bodyWeight?: number;
}

export interface WeeklySummary {
  weekStart: string;
  weekEnd: string;
  totalSteps: number;
  avgSleepHours: number;
  workoutCount: number;
  totalVolume: number;
  avgMood?: number;
}

export interface WeightPrediction {
  projectedDate: string | null; // ISO date string or null if not achievable
  daysUntilGoal: number | null;
  weeklyRate: number; // kg per week (negative = losing)
  trend: 'on_track' | 'too_slow' | 'gaining' | 'no_data' | 'goal_reached';
  confidence: 'high' | 'medium' | 'low';
}

// ─── UI STATE TYPES ───────────────────────────────────────────────────────────

export type ActiveTab = 'diary' | 'workouts' | 'progress';

export interface WorkoutBuilderState {
  templates: WorkoutTemplate[];
  selectedTemplate: WorkoutTemplate | null;
}

export type MetricType = 'volume' | 'topSet' | 'estimated1RM';

export type GraphPeriod = '1M' | '3M' | '6M' | '1Y' | 'ALL';
