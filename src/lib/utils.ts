// ─── ID Generation ────────────────────────────────────────────────────────────

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// ─── Date Utilities ───────────────────────────────────────────────────────────

export function toDateString(date: Date = new Date()): string {
  return date.toISOString().split('T')[0];
}

export function formatDate(dateStr: string, opts?: Intl.DateTimeFormatOptions): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...opts });
}

export function formatShortDate(dateStr: string): string {
  return formatDate(dateStr, { day: 'numeric', month: 'short' });
}

export function getWeekStart(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toDateString(d);
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

export function getRangeStart(period: string): string {
  const today = new Date();
  switch (period) {
    case '1M': today.setMonth(today.getMonth() - 1); break;
    case '3M': today.setMonth(today.getMonth() - 3); break;
    case '6M': today.setMonth(today.getMonth() - 6); break;
    case '1Y': today.setFullYear(today.getFullYear() - 1); break;
    case 'ALL': return '2000-01-01';
  }
  return toDateString(today);
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getCalendarDays(year: number, month: number): (string | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = getDaysInMonth(year, month);
  const startPadding = firstDay === 0 ? 6 : firstDay - 1;
  const days: (string | null)[] = [];
  for (let i = 0; i < startPadding; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    days.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return days;
}

// ─── Analytics ───────────────────────────────────────────────────────────────

import type {
  DiaryEntry,
  ExerciseDataPoint,
  ExerciseProgress,
  DailyStats,
  WeeklySummary,
  SetEntry,
  WeightPrediction,
} from '@/types';

export function calcVolume(sets: SetEntry[]): number {
  return sets.reduce((sum, s) => sum + (s.completed ? s.weight * s.reps : 0), 0);
}

export function calcTopSet(sets: SetEntry[]): number {
  return sets.reduce((max, s) => (s.completed && s.weight > max ? s.weight : max), 0);
}

export function calcEstimated1RM(sets: SetEntry[]): number {
  let best = 0;
  for (const s of sets) {
    if (!s.completed) continue;
    const e1rm = s.weight * (1 + s.reps / 30);
    if (e1rm > best) best = e1rm;
  }
  return Math.round(best * 10) / 10;
}

export function buildExerciseProgress(entries: DiaryEntry[], exerciseName: string): ExerciseProgress {
  const dataPoints: ExerciseDataPoint[] = [];
  const sortedEntries = [...entries].sort((a, b) => a.date.localeCompare(b.date));

  for (const entry of sortedEntries) {
    for (const workout of entry.workouts) {
      for (const ex of workout.exercises) {
        if (ex.name.toLowerCase() !== exerciseName.toLowerCase()) continue;
        const completedSets = ex.sets.filter((s) => s.completed);
        if (completedSets.length === 0) continue;

        const volume = calcVolume(completedSets);
        const topSetWeight = calcTopSet(completedSets);
        const estimated1RM = calcEstimated1RM(completedSets);
        const totalReps = completedSets.reduce((s, set) => s + set.reps, 0);

        const existing = dataPoints.find((dp) => dp.date === entry.date);
        if (existing) {
          existing.volume += volume;
          existing.topSetWeight = Math.max(existing.topSetWeight, topSetWeight);
          existing.estimated1RM = Math.max(existing.estimated1RM, estimated1RM);
          existing.totalReps += totalReps;
          existing.totalSets += completedSets.length;
        } else {
          dataPoints.push({ date: entry.date, volume, topSetWeight, estimated1RM, totalReps, totalSets: completedSets.length });
        }
      }
    }
  }

  return { exerciseName, templateId: '', dataPoints, trend: detectTrend(dataPoints) };
}

function detectTrend(points: ExerciseDataPoint[]): ExerciseProgress['trend'] {
  if (points.length < 3) return 'insufficient_data';
  const last5 = points.slice(-5);
  const weights = last5.map((p) => p.topSetWeight);
  let increases = 0, decreases = 0;
  for (let i = 1; i < weights.length; i++) {
    if (weights[i] > weights[i - 1]) increases++;
    else if (weights[i] < weights[i - 1]) decreases++;
  }
  if (increases >= 2 && decreases === 0) return 'improving';
  if (decreases >= 2) return 'declining';
  return 'plateauing';
}

export function buildDailyStats(entries: DiaryEntry[]): DailyStats[] {
  return entries.map((e) => {
    const totalVolume = e.workouts.reduce(
      (wSum, w) => wSum + w.exercises.reduce((eSum, ex) => eSum + calcVolume(ex.sets.filter((s) => s.completed)), 0), 0
    );
    return { date: e.date, steps: e.steps ?? 0, sleepHours: e.sleepHours ?? 0, workoutCount: e.workouts.length, totalVolume: Math.round(totalVolume), bodyWeight: e.bodyWeight };
  });
}

export function buildWeeklySummaries(entries: DiaryEntry[]): WeeklySummary[] {
  const byWeek = new Map<string, DiaryEntry[]>();
  for (const entry of entries) {
    const weekKey = getWeekStart(entry.date);
    if (!byWeek.has(weekKey)) byWeek.set(weekKey, []);
    byWeek.get(weekKey)!.push(entry);
  }
  return Array.from(byWeek.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([weekStart, weekEntries]) => {
    const totalVolume = weekEntries.reduce((sum, e) => sum + e.workouts.reduce((wSum, w) => wSum + w.exercises.reduce((eSum, ex) => eSum + calcVolume(ex.sets.filter((s) => s.completed)), 0), 0), 0);
    const sleepEntries = weekEntries.filter((e) => e.sleepHours);
    const avgSleep = sleepEntries.length ? sleepEntries.reduce((s, e) => s + (e.sleepHours ?? 0), 0) / sleepEntries.length : 0;
    const moodEntries = weekEntries.filter((e) => e.mood);
    const avgMood = moodEntries.length ? moodEntries.reduce((s, e) => s + (e.mood ?? 0), 0) / moodEntries.length : undefined;
    return { weekStart, weekEnd: addDays(weekStart, 6), totalSteps: weekEntries.reduce((s, e) => s + (e.steps ?? 0), 0), avgSleepHours: Math.round(avgSleep * 10) / 10, workoutCount: weekEntries.reduce((s, e) => s + e.workouts.length, 0), totalVolume: Math.round(totalVolume), avgMood };
  });
}

// ─── Weight Prediction ────────────────────────────────────────────────────────

export function predictGoalWeight(entries: DiaryEntry[], goalWeight: number): WeightPrediction {
  // Collect all weight entries sorted by date
  const weightData = entries
    .filter((e) => e.bodyWeight != null && e.bodyWeight > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => ({ date: e.date, weight: e.bodyWeight as number }));

  if (weightData.length === 0) {
    return { projectedDate: null, daysUntilGoal: null, weeklyRate: 0, trend: 'no_data', confidence: 'low' };
  }

  const latestWeight = weightData[weightData.length - 1].weight;

  // Already at goal
  if (Math.abs(latestWeight - goalWeight) < 0.5) {
    return { projectedDate: toDateString(), daysUntilGoal: 0, weeklyRate: 0, trend: 'goal_reached', confidence: 'high' };
  }

  if (weightData.length < 2) {
    return { projectedDate: null, daysUntilGoal: null, weeklyRate: 0, trend: 'no_data', confidence: 'low' };
  }

  // Linear regression on recent data (last 30 days preferred, else all)
  const recentCutoff = addDays(toDateString(), -30);
  let regressionData = weightData.filter((d) => d.date >= recentCutoff);
  if (regressionData.length < 3) regressionData = weightData;

  // Convert dates to numeric offsets (days from first point)
  const t0 = new Date(regressionData[0].date + 'T00:00:00').getTime();
  const points = regressionData.map((d) => ({
    x: (new Date(d.date + 'T00:00:00').getTime() - t0) / (1000 * 60 * 60 * 24),
    y: d.weight,
  }));

  // Least squares linear regression
  const n = points.length;
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumX2 = points.reduce((s, p) => s + p.x * p.x, 0);

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) {
    return { projectedDate: null, daysUntilGoal: null, weeklyRate: 0, trend: 'no_data', confidence: 'low' };
  }

  const slope = (n * sumXY - sumX * sumY) / denominator; // kg per day
  const intercept = (sumY - slope * sumX) / n;

  const weeklyRate = Math.round(slope * 7 * 100) / 100; // kg per week

  // Current x value (days since t0 to today)
  const todayT = new Date().getTime();
  const currentX = (todayT - t0) / (1000 * 60 * 60 * 24);
  const predictedCurrentWeight = slope * currentX + intercept;

  const needsToLose = goalWeight < latestWeight;
  const trendingCorrectDirection = needsToLose ? slope < 0 : slope > 0;

  if (!trendingCorrectDirection) {
    const trend = needsToLose ? 'gaining' : 'gaining';
    return { projectedDate: null, daysUntilGoal: null, weeklyRate, trend: 'gaining', confidence: regressionData.length >= 7 ? 'high' : 'medium' };
  }

  if (Math.abs(slope) < 0.001) {
    return { projectedDate: null, daysUntilGoal: null, weeklyRate, trend: 'too_slow', confidence: 'low' };
  }

  // x at goalWeight: goalWeight = slope * x + intercept → x = (goalWeight - intercept) / slope
  const xAtGoal = (goalWeight - intercept) / slope;
  const daysFromT0ToGoal = xAtGoal;
  const daysUntilGoal = Math.round(daysFromT0ToGoal - currentX);

  if (daysUntilGoal < 0 || daysUntilGoal > 730) {
    return { projectedDate: null, daysUntilGoal: null, weeklyRate, trend: 'too_slow', confidence: 'low' };
  }

  const projectedDate = addDays(toDateString(), daysUntilGoal);
  const confidence = regressionData.length >= 10 ? 'high' : regressionData.length >= 5 ? 'medium' : 'low';

  return { projectedDate, daysUntilGoal, weeklyRate, trend: 'on_track', confidence };
}

// Build weight chart data with trend line and goal projection
export function buildWeightChartData(
  entries: DiaryEntry[],
  goalWeight?: number
): { actual: Array<{ date: string; weight: number | null; projected?: number | null }>; } {
  const weightData = entries
    .filter((e) => e.bodyWeight != null && e.bodyWeight > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (weightData.length < 2) {
    return { actual: weightData.map((e) => ({ date: formatShortDate(e.date), weight: e.weight ?? e.bodyWeight ?? null })) };
  }

  // Build regression for projection
  const t0 = new Date(weightData[0].date + 'T00:00:00').getTime();
  const points = weightData.map((e) => ({
    x: (new Date(e.date + 'T00:00:00').getTime() - t0) / (1000 * 60 * 60 * 24),
    y: e.bodyWeight as number,
  }));

  const n = points.length;
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumX2 = points.reduce((s, p) => s + p.x * p.x, 0);
  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return { actual: weightData.map((e) => ({ date: formatShortDate(e.date), weight: e.bodyWeight ?? null })) };

  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  // Build chart: actual points + projected future points
  const result: Array<{ date: string; weight: number | null; projected: number | null }> = [];

  // Actual data points
  weightData.forEach((e) => {
    result.push({ date: formatShortDate(e.date), weight: e.bodyWeight ?? null, projected: null });
  });

  // Add trend/projection points into the future (up to 90 days or until goal)
  if (goalWeight != null && Math.abs(slope) > 0.001) {
    const lastX = points[points.length - 1].x;
    const todayX = (new Date().getTime() - t0) / (1000 * 60 * 60 * 24);
    const xAtGoal = (goalWeight - intercept) / slope;
    const needsToLose = goalWeight < (weightData[weightData.length - 1].bodyWeight ?? 0);
    const trendingRight = needsToLose ? slope < 0 : slope > 0;

    if (trendingRight && xAtGoal > todayX && xAtGoal - todayX <= 365) {
      // Add projection points every 14 days
      const steps = Math.min(10, Math.ceil((xAtGoal - lastX) / 14));
      for (let i = 1; i <= steps; i++) {
        const x = lastX + (i / steps) * (xAtGoal - lastX);
        const projDate = new Date(t0 + x * 24 * 60 * 60 * 1000);
        const projWeight = Math.round((slope * x + intercept) * 10) / 10;
        result.push({ date: formatShortDate(toDateString(projDate)), weight: null, projected: projWeight });
      }
    }
  }

  return { actual: result };
}

// ─── Workout cloning ──────────────────────────────────────────────────────────

import type { WorkoutTemplate, WorkoutInstance, ExerciseInstance } from '@/types';

export function cloneTemplateToInstance(template: WorkoutTemplate): WorkoutInstance {
  return {
    id: generateId(),
    templateId: template.id,
    name: template.name,
    exercises: template.exercises.map((ex): ExerciseInstance => ({
      id: generateId(),
      templateId: ex.id,
      name: ex.name,
      sets: ex.defaultSets.map((s) => ({ id: generateId(), reps: s.reps, weight: s.weight, completed: false })),
      notes: ex.notes,
    })),
    startedAt: new Date().toISOString(),
  };
}

export function getLastUsedWeights(entries: DiaryEntry[], exerciseName: string): Map<number, number> {
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  for (const entry of sorted) {
    for (const workout of entry.workouts) {
      for (const ex of workout.exercises) {
        if (ex.name.toLowerCase() === exerciseName.toLowerCase()) {
          const map = new Map<number, number>();
          ex.sets.forEach((s, i) => map.set(i, s.weight));
          return map;
        }
      }
    }
  }
  return new Map();
}
