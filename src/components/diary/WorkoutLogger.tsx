'use client';

import { useState } from 'react';
import type { WorkoutInstance, ExerciseInstance } from '@/types';
import { useFitTrackStore } from '@/store/fittrack';
import { calcVolume, calcTopSet } from '@/lib/utils';

interface Props {
  date: string;
  workout: WorkoutInstance;
}

export function WorkoutLogger({ date, workout }: Props) {
  const removeWorkout = useFitTrackStore((s) => s.removeWorkoutFromDay);
  const [collapsed, setCollapsed] = useState(false);

  const totalVolume = workout.exercises.reduce((sum, ex) => sum + calcVolume(ex.sets.filter((s) => s.completed)), 0);
  const completedSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0);
  const totalSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  return (
    <div className="card fade-in" style={{ marginBottom: '0.75rem', padding: 0, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', borderBottom: collapsed ? 'none' : '1px solid var(--border)', cursor: 'pointer' }} onClick={() => setCollapsed((c) => !c)}>
        <div>
          <h3 style={{ fontWeight: 600 }}>{workout.name}</h3>
          <div style={{ display: 'flex', gap: '0.875rem', marginTop: '2px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{completedSets}/{totalSets} sets</span>
            {totalVolume > 0 && <span style={{ fontSize: '0.75rem', color: 'var(--accent)' }}>{Math.round(totalVolume).toLocaleString()} kg vol</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button onClick={(e) => { e.stopPropagation(); removeWorkout(date, workout.id); }} style={{ color: 'var(--danger)', fontSize: '1rem', padding: '4px' }}>✕</button>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{collapsed ? '▼' : '▲'}</span>
        </div>
      </div>
      {!collapsed && (
        <div>
          {workout.exercises.map((exercise) => (
            <ExerciseLog key={exercise.id} date={date} workoutId={workout.id} exercise={exercise} />
          ))}
        </div>
      )}
    </div>
  );
}

function ExerciseLog({ date, workoutId, exercise }: { date: string; workoutId: string; exercise: ExerciseInstance }) {
  const updateSet = useFitTrackStore((s) => s.updateSet);
  const addSet = useFitTrackStore((s) => s.addSet);
  const removeSet = useFitTrackStore((s) => s.removeSet);
  const toggleSetComplete = useFitTrackStore((s) => s.toggleSetComplete);

  const topSet = calcTopSet(exercise.sets.filter((s) => s.completed));
  const completedCount = exercise.sets.filter((s) => s.completed).length;

  return (
    <div style={{ borderBottom: '1px solid var(--border)', padding: '0.75rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 500, color: completedCount > 0 ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{exercise.name}</h3>
        {topSet > 0 && <span className="badge" style={{ background: 'var(--accent-subtle)', color: 'var(--accent)', fontSize: '0.7rem' }}>top {topSet}kg</span>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '32px 1fr 1fr 32px', gap: '6px', paddingBottom: '4px' }}>
          <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textAlign: 'center' }}>Set</span>
          <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textAlign: 'center' }}>kg</span>
          <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textAlign: 'center' }}>Reps</span>
          <span />
        </div>
        {exercise.sets.map((set, idx) => (
          <div key={set.id} style={{ display: 'grid', gridTemplateColumns: '32px 1fr 1fr 32px', gap: '6px', alignItems: 'center', opacity: set.completed ? 1 : 0.7 }}>
            <button
              onClick={() => toggleSetComplete(date, workoutId, exercise.id, set.id)}
              style={{ width: '28px', height: '28px', borderRadius: '50%', border: `2px solid ${set.completed ? 'var(--accent)' : 'var(--border-mid)'}`, background: set.completed ? 'var(--accent)' : 'transparent', color: set.completed ? 'var(--text-on-accent)' : 'var(--text-muted)', fontSize: '0.6875rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.15s' }}
            >
              {set.completed ? '✓' : idx + 1}
            </button>
            <input type="number" value={set.weight} onChange={(e) => updateSet(date, workoutId, exercise.id, set.id, { weight: parseFloat(e.target.value) || 0 })} style={{ textAlign: 'center', padding: '0.4rem 0.25rem', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '0.9375rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }} />
            <input type="number" value={set.reps} onChange={(e) => updateSet(date, workoutId, exercise.id, set.id, { reps: parseInt(e.target.value) || 0 })} style={{ textAlign: 'center', padding: '0.4rem 0.25rem', fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '0.9375rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }} />
            <button onClick={() => removeSet(date, workoutId, exercise.id, set.id)} style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>✕</button>
          </div>
        ))}
        <button onClick={() => addSet(date, workoutId, exercise.id)} style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8125rem', padding: '6px', border: '1px dashed var(--border-mid)', borderRadius: 'var(--radius-sm)', marginTop: '2px', width: '100%' }}>+ Add Set</button>
      </div>
    </div>
  );
}
