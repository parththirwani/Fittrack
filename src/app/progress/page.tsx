'use client';

import { useState, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar, ReferenceLine, Area, AreaChart,
  ComposedChart,
} from 'recharts';
import { useFitTrackStore } from '@/store/fittrack';
import {
  buildExerciseProgress,
  buildDailyStats,
  buildWeeklySummaries,
  getRangeStart,
  formatShortDate,
  predictGoalWeight,
  buildWeightChartData,
  toDateString,
  addDays,
} from '@/lib/utils';
import type { MetricType, GraphPeriod, WeightPrediction } from '@/types';

const PERIODS: GraphPeriod[] = ['1M', '3M', '6M', '1Y', 'ALL'];
const METRICS: { value: MetricType; label: string }[] = [
  { value: 'volume', label: 'Volume (kg)' },
  { value: 'topSet', label: 'Top Set (kg)' },
  { value: 'estimated1RM', label: 'Est. 1RM (kg)' },
];

export default function ProgressPage() {
  const diaryEntries = useFitTrackStore((s) => s.diaryEntries);
  const settings = useFitTrackStore((s) => s.settings);
  const updateSettings = useFitTrackStore((s) => s.updateSettings);

  const [period, setPeriod] = useState<GraphPeriod>('3M');
  const [metric, setMetric] = useState<MetricType>('volume');
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [goalWeightInput, setGoalWeightInput] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);

  const allEntries = useMemo(() => Array.from(diaryEntries.values()), [diaryEntries]);

  const rangeStart = getRangeStart(period);
  const filteredEntries = useMemo(
    () => allEntries.filter((e) => e.date >= rangeStart).sort((a, b) => a.date.localeCompare(b.date)),
    [allEntries, rangeStart]
  );

  const exerciseNames = useMemo(() => {
    const names = new Set<string>();
    allEntries.forEach((e) => e.workouts.forEach((w) => w.exercises.forEach((ex) => names.add(ex.name))));
    return Array.from(names).sort();
  }, [allEntries]);

  const activeExercise = selectedExercise || exerciseNames[0] || '';

  const exerciseProgress = useMemo(
    () => activeExercise ? buildExerciseProgress(filteredEntries, activeExercise) : null,
    [filteredEntries, activeExercise]
  );

  const dailyStats = useMemo(() => buildDailyStats(filteredEntries), [filteredEntries]);
  const weeklySummaries = useMemo(() => buildWeeklySummaries(allEntries).slice(-12), [allEntries]);

  const chartData = useMemo(() => {
    if (!exerciseProgress) return [];
    return exerciseProgress.dataPoints.map((dp) => ({
      date: formatShortDate(dp.date),
      value: metric === 'volume' ? dp.volume : metric === 'topSet' ? dp.topSetWeight : dp.estimated1RM,
    }));
  }, [exerciseProgress, metric]);

  const trendColor =
    exerciseProgress?.trend === 'improving' ? 'var(--success)'
    : exerciseProgress?.trend === 'declining' ? 'var(--danger)'
    : 'var(--warning)';

  // Weight / goal logic
  const goalWeight = settings?.goalWeight;
  const weightEntries = useMemo(
    () => allEntries.filter((e) => e.bodyWeight != null).sort((a, b) => a.date.localeCompare(b.date)),
    [allEntries]
  );
  const prediction = useMemo(
    () => goalWeight ? predictGoalWeight(allEntries, goalWeight) : null,
    [allEntries, goalWeight]
  );
  const weightChartData = useMemo(
    () => buildWeightChartData(weightEntries, goalWeight).actual,
    [weightEntries, goalWeight]
  );

  const latestWeight = weightEntries.length > 0 ? weightEntries[weightEntries.length - 1].bodyWeight : null;

  const saveGoalWeight = () => {
    const val = parseFloat(goalWeightInput);
    if (!isNaN(val) && val > 0) {
      updateSettings({ goalWeight: val });
    }
    setEditingGoal(false);
    setGoalWeightInput('');
  };

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1>Progress</h1>
        {exerciseProgress && (
          <span className="badge" style={{ background: trendColor + '20', color: trendColor, textTransform: 'capitalize' }}>
            {exerciseProgress.trend.replace('_', ' ')}
          </span>
        )}
      </div>

      {/* ─── Goal Weight Card ─────────────────────────────────────────────── */}
      <GoalWeightCard
        goalWeight={goalWeight}
        latestWeight={latestWeight ?? undefined}
        prediction={prediction}
        editingGoal={editingGoal}
        goalWeightInput={goalWeightInput}
        setGoalWeightInput={setGoalWeightInput}
        setEditingGoal={setEditingGoal}
        saveGoalWeight={saveGoalWeight}
      />

      {/* ─── Body Weight Chart ────────────────────────────────────────────── */}
      {weightChartData.length > 0 && (
        <>
          <SectionTitle style={{ marginTop: '1.25rem' }}>Body Weight</SectionTitle>
          <div className="card" style={{ padding: '1rem 0.25rem 0.5rem', marginBottom: '1.25rem' }}>
            <ResponsiveContainer width="100%" height={200}>
              <ComposedChart data={weightChartData} margin={{ left: -10, right: 10 }}>
                <defs>
                  <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4ea9ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4ea9ff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c5f135" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#c5f135" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                <YAxis
                  tick={{ fontSize: 10 }}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ color: 'var(--text-secondary)' }}
                  formatter={(value: number | null, name: string) => {
                    if (value == null) return [null, name];
                    return [`${value} kg`, name === 'weight' ? 'Actual' : 'Projected'];
                  }}
                />
                {/* Goal weight reference line */}
                {goalWeight && (
                  <ReferenceLine
                    y={goalWeight}
                    stroke="#c5f135"
                    strokeDasharray="5 5"
                    strokeOpacity={0.8}
                    label={{ value: `Goal: ${goalWeight}kg`, fontSize: 10, fill: '#c5f135', position: 'insideTopLeft' }}
                  />
                )}
                {/* Actual weight area */}
                <Area
                  type="monotone"
                  dataKey="weight"
                  stroke="#4ea9ff"
                  strokeWidth={2}
                  fill="url(#weightGrad)"
                  dot={{ fill: '#4ea9ff', r: 3 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                  name="weight"
                />
                {/* Projected weight line */}
                <Line
                  type="monotone"
                  dataKey="projected"
                  stroke="#c5f135"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={{ fill: '#c5f135', r: 3 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                  name="projected"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {exerciseNames.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Period selector */}
          <div style={{ display: 'flex', gap: '0.375rem', marginBottom: '1.25rem', overflowX: 'auto', paddingBottom: '4px' }}>
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                style={{
                  padding: '4px 12px', borderRadius: '999px', fontSize: '0.8125rem',
                  fontWeight: period === p ? 600 : 400,
                  background: period === p ? 'var(--accent)' : 'var(--bg-elevated)',
                  color: period === p ? 'var(--text-on-accent)' : 'var(--text-secondary)',
                  border: 'none', whiteSpace: 'nowrap', flexShrink: 0,
                }}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Exercise selector */}
          <select value={activeExercise} onChange={(e) => setSelectedExercise(e.target.value)} style={{ marginBottom: '0.875rem' }}>
            {exerciseNames.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>

          {/* Metric selector */}
          <div style={{ display: 'flex', gap: '0.375rem', marginBottom: '1.25rem' }}>
            {METRICS.map((m) => (
              <button
                key={m.value}
                onClick={() => setMetric(m.value)}
                style={{
                  padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem',
                  fontWeight: metric === m.value ? 600 : 400,
                  background: metric === m.value ? 'var(--accent-subtle)' : 'transparent',
                  color: metric === m.value ? 'var(--accent)' : 'var(--text-muted)',
                  border: `1px solid ${metric === m.value ? 'var(--border-active)' : 'var(--border)'}`,
                  whiteSpace: 'nowrap', flex: 1,
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Strength chart */}
          <SectionTitle>{activeExercise} — {METRICS.find((m) => m.value === metric)?.label}</SectionTitle>
          {chartData.length < 2 ? (
            <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
              <p>Not enough data yet. Log this exercise a few times to see progress.</p>
            </div>
          ) : (
            <div className="card" style={{ padding: '1rem 0.25rem 0.5rem' }}>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData} margin={{ left: -10, right: 10 }}>
                  <defs>
                    <linearGradient id="accentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c5f135" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#c5f135" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }} labelStyle={{ color: 'var(--text-secondary)' }} itemStyle={{ color: 'var(--accent)' }} />
                  <Area type="monotone" dataKey="value" stroke="#c5f135" strokeWidth={2} fill="url(#accentGrad)" dot={{ fill: '#c5f135', r: 3 }} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Steps chart */}
          <SectionTitle style={{ marginTop: '1.5rem' }}>Daily Steps</SectionTitle>
          <div className="card" style={{ padding: '1rem 0.25rem 0.5rem' }}>
            {dailyStats.filter((d) => d.steps > 0).length < 1 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.875rem', padding: '1.5rem 0' }}>Log your steps in the Diary to see them here.</p>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={dailyStats} margin={{ left: -10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={formatShortDate} tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }} itemStyle={{ color: 'var(--info)' }} />
                  <ReferenceLine y={10000} stroke="var(--accent)" strokeDasharray="4 4" strokeOpacity={0.5} label={{ value: '10k', fontSize: 9, fill: 'var(--accent)' }} />
                  <Bar dataKey="steps" fill="#4ea9ff" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Sleep chart */}
          <SectionTitle style={{ marginTop: '1.5rem' }}>Sleep (hours)</SectionTitle>
          <div className="card" style={{ padding: '1rem 0.25rem 0.5rem', marginBottom: '0' }}>
            {dailyStats.filter((d) => d.sleepHours > 0).length < 1 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.875rem', padding: '1.5rem 0' }}>Log your sleep in the Diary to see trends.</p>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={dailyStats.filter((d) => d.sleepHours > 0)} margin={{ left: -10, right: 10 }}>
                  <defs>
                    <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#b47fff" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#b47fff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tickFormatter={formatShortDate} tick={{ fontSize: 9 }} />
                  <YAxis domain={[0, 12]} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }} itemStyle={{ color: '#b47fff' }} />
                  <ReferenceLine y={8} stroke="#b47fff" strokeDasharray="4 4" strokeOpacity={0.5} label={{ value: '8h', fontSize: 9, fill: '#b47fff' }} />
                  <Area type="monotone" dataKey="sleepHours" stroke="#b47fff" strokeWidth={2} fill="url(#sleepGrad)" dot={{ fill: '#b47fff', r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Weekly Volume */}
          {weeklySummaries.length > 0 && (
            <>
              <SectionTitle style={{ marginTop: '1.5rem' }}>Weekly Volume</SectionTitle>
              <div className="card" style={{ padding: '1rem 0.25rem 0.5rem' }}>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={weeklySummaries} margin={{ left: -10, right: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="weekStart" tickFormatter={formatShortDate} tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }} itemStyle={{ color: 'var(--accent)' }} />
                    <Bar dataKey="totalVolume" name="Volume (kg)" fill="#c5f135" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

// ─── Goal Weight Card ─────────────────────────────────────────────────────────

function GoalWeightCard({
  goalWeight,
  latestWeight,
  prediction,
  editingGoal,
  goalWeightInput,
  setGoalWeightInput,
  setEditingGoal,
  saveGoalWeight,
}: {
  goalWeight?: number;
  latestWeight?: number;
  prediction: ReturnType<typeof predictGoalWeight> | null;
  editingGoal: boolean;
  goalWeightInput: string;
  setGoalWeightInput: (v: string) => void;
  setEditingGoal: (v: boolean) => void;
  saveGoalWeight: () => void;
}) {
  const predictionInfo = getPredictionDisplay(prediction);

  return (
    <div
      className="card"
      style={{
        background: 'linear-gradient(135deg, var(--bg-card) 0%, #1a2010 100%)',
        border: '1px solid var(--border-active)',
        marginBottom: '0',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
            Goal Weight
          </p>
          {editingGoal ? (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '4px' }}>
              <input
                type="number"
                value={goalWeightInput}
                onChange={(e) => setGoalWeightInput(e.target.value)}
                placeholder={goalWeight ? String(goalWeight) : 'e.g. 75'}
                onKeyDown={(e) => e.key === 'Enter' && saveGoalWeight()}
                autoFocus
                style={{ width: '90px', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '1rem' }}
              />
              <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>kg</span>
              <button onClick={saveGoalWeight} className="btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8125rem' }}>Save</button>
              <button onClick={() => setEditingGoal(false)} className="btn-ghost" style={{ padding: '0.35rem 0.625rem', fontSize: '0.8125rem' }}>✕</button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
                {goalWeight ?? '—'}
              </span>
              {goalWeight && <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>kg</span>}
            </div>
          )}
        </div>

        <div style={{ textAlign: 'right' }}>
          {latestWeight && (
            <div style={{ marginBottom: '6px' }}>
              <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Current</p>
              <p style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>{latestWeight} kg</p>
            </div>
          )}
          {!editingGoal && (
            <button
              onClick={() => { setEditingGoal(true); setGoalWeightInput(goalWeight ? String(goalWeight) : ''); }}
              className="btn-ghost"
              style={{ fontSize: '0.75rem', padding: '4px 10px' }}
            >
              {goalWeight ? 'Edit' : '+ Set Goal'}
            </button>
          )}
        </div>
      </div>

      {/* Prediction display */}
      {prediction && goalWeight && (
        <div
          style={{
            marginTop: '0.875rem',
            paddingTop: '0.875rem',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.25rem' }}>{predictionInfo.icon}</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 500, color: predictionInfo.color }}>
              {predictionInfo.headline}
            </span>
            <span
              className="badge"
              style={{ background: predictionInfo.color + '20', color: predictionInfo.color, marginLeft: 'auto' }}
            >
              {prediction.confidence} confidence
            </span>
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {predictionInfo.detail}
          </p>
          {prediction.weeklyRate !== 0 && (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Current rate: <span style={{ color: prediction.weeklyRate < 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                {prediction.weeklyRate > 0 ? '+' : ''}{prediction.weeklyRate} kg/week
              </span>
            </p>
          )}
        </div>
      )}

      {!goalWeight && !editingGoal && (
        <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
          Set a goal weight to see an AI prediction of when you'll reach it.
        </p>
      )}
    </div>
  );
}

function getPredictionDisplay(prediction: ReturnType<typeof predictGoalWeight> | null) {
  if (!prediction) return { icon: '🎯', headline: 'Set a goal to get predictions', detail: '', color: 'var(--text-muted)' };

  switch (prediction.trend) {
    case 'goal_reached':
      return { icon: '🏆', headline: 'Goal reached!', detail: "You're already at your goal weight. Amazing work!", color: 'var(--success)' };
    case 'on_track': {
      const days = prediction.daysUntilGoal!;
      const months = Math.round(days / 30.4);
      const dateStr = prediction.projectedDate ? new Date(prediction.projectedDate + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      const timeStr = days < 30 ? `${days} days` : months < 12 ? `~${months} months` : `~${Math.round(months / 12 * 10) / 10} years`;
      return {
        icon: '📈',
        headline: `On track — estimated ${timeStr}`,
        detail: `Based on your progress, you could reach your goal around ${dateStr}.`,
        color: 'var(--success)',
      };
    }
    case 'gaining':
      return {
        icon: '⚠️',
        headline: 'Moving away from goal',
        detail: 'Your weight is trending in the opposite direction. Focus on consistency to reverse the trend.',
        color: 'var(--danger)',
      };
    case 'too_slow':
      return {
        icon: '🐢',
        headline: 'Progress too slow to predict',
        detail: 'Your weight is barely changing. Log more consistently to get a better prediction.',
        color: 'var(--warning)',
      };
    case 'no_data':
    default:
      return {
        icon: '📊',
        headline: 'Not enough data yet',
        detail: 'Log your body weight in the Diary for at least 5–7 days to get a prediction.',
        color: 'var(--text-muted)',
      };
  }
}

function SectionTitle({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, marginBottom: '0.5rem', ...style }}>
      {children}
    </p>
  );
}

function EmptyState() {
  return (
    <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '4rem 1rem' }}>
      <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>📈</div>
      <p style={{ fontWeight: 500, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>No data yet</p>
      <p style={{ fontSize: '0.875rem' }}>Create a workout template, then log it in your Diary to see progress graphs here.</p>
    </div>
  );
}
