'use client';

import { useState } from 'react';
import { useFitTrackStore } from '@/store/fittrack';
import { toDateString, getCalendarDays, formatDate, formatShortDate } from '@/lib/utils';
import { WorkoutLogger } from '@/components/diary/WorkoutLogger';
import { DailyStats } from '@/components/diary/DailyStats';
import { AddWorkoutModal } from '@/components/diary/AddWorkoutModal';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function DiaryPage() {
  const today = toDateString();
  const [viewDate, setViewDate] = useState(() => new Date());
  const [showAddWorkout, setShowAddWorkout] = useState(false);

  const selectedDate = useFitTrackStore((s) => s.selectedDate);
  const setSelectedDate = useFitTrackStore((s) => s.setSelectedDate);
  const diaryEntries = useFitTrackStore((s) => s.diaryEntries);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const calDays = getCalendarDays(year, month);
  const entry = diaryEntries.get(selectedDate);

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Today</p>
          <h1 style={{ fontSize: '1.5rem' }}>{formatDate(today)}</h1>
        </div>
        <div style={{ background: 'var(--accent)', color: 'var(--text-on-accent)', borderRadius: '50%', width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem' }}>
          📓
        </div>
      </div>

      {/* Calendar */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.875rem' }}>
          <button onClick={prevMonth} className="btn-ghost" style={{ padding: '4px 10px' }}>‹</button>
          <span style={{ fontWeight: 600, fontSize: '0.9375rem' }}>
            {viewDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </span>
          <button onClick={nextMonth} className="btn-ghost" style={{ padding: '4px 10px' }}>›</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: '4px' }}>
          {DAYS.map((d, i) => (
            <div key={i} style={{ textAlign: 'center', fontSize: '0.6875rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em', padding: '4px 0' }}>{d}</div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
          {calDays.map((date, i) => {
            if (!date) return <div key={i} />;
            const hasEntry = diaryEntries.has(date);
            const hasWorkout = diaryEntries.get(date)?.workouts.length;
            const isToday = date === today;
            const isSelected = date === selectedDate;

            return (
              <button
                key={date}
                onClick={() => setSelectedDate(date)}
                style={{
                  aspectRatio: '1',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px',
                  borderRadius: 'var(--radius-sm)', fontSize: '0.8125rem',
                  fontWeight: isSelected || isToday ? 600 : 400,
                  background: isSelected ? 'var(--accent)' : isToday ? 'var(--accent-subtle)' : 'transparent',
                  color: isSelected ? 'var(--text-on-accent)' : isToday ? 'var(--accent)' : 'var(--text-primary)',
                  position: 'relative', border: 'none', cursor: 'pointer', padding: '6px 2px',
                }}
              >
                {date.split('-')[2].replace(/^0/, '')}
                {hasEntry && !isSelected && (
                  <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: hasWorkout ? 'var(--accent)' : 'var(--text-muted)' }} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ marginBottom: '0.75rem' }}>
        <h2 style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>
          {selectedDate === today ? 'Today' : formatShortDate(selectedDate)}
        </h2>
      </div>

      <DailyStats date={selectedDate} entry={entry} />

      {entry?.workouts.map((workout) => (
        <WorkoutLogger key={workout.id} date={selectedDate} workout={workout} />
      ))}

      <button
        onClick={() => setShowAddWorkout(true)}
        className="btn-ghost"
        style={{ width: '100%', marginTop: '0.75rem', justifyContent: 'center', padding: '0.875rem' }}
      >
        + Add Workout
      </button>

      {showAddWorkout && <AddWorkoutModal date={selectedDate} onClose={() => setShowAddWorkout(false)} />}
    </div>
  );
}
