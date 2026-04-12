'use client';

import { useFitTrackStore } from '@/store/fittrack';

interface Props {
  date: string;
  onClose: () => void;
}

export function AddWorkoutModal({ date, onClose }: Props) {
  const templates = useFitTrackStore((s) => s.templates);
  const addWorkoutToDay = useFitTrackStore((s) => s.addWorkoutToDay);

  const handleSelect = async (templateId: string) => {
    await addWorkoutToDay(date, templateId);
    onClose();
  };

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, backdropFilter: 'blur(4px)' }} />
      <div className="fade-in" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'var(--bg-surface)', borderTop: '1px solid var(--border)', borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0', padding: '1.5rem 1rem calc(var(--nav-height) + var(--safe-bottom) + 1rem)', zIndex: 201, maxHeight: '70dvh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h2>Select Workout</h2>
          <button onClick={onClose} style={{ color: 'var(--text-muted)', fontSize: '1.25rem' }}>✕</button>
        </div>
        {templates.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0' }}>
            <p style={{ marginBottom: '0.5rem' }}>No workout templates yet.</p>
            <p style={{ fontSize: '0.875rem' }}>Create one in the Workouts tab first.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {templates.map((t) => (
              <button key={t.id} onClick={() => handleSelect(t.id)} className="card" style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.875rem', transition: 'border-color 0.15s, background 0.15s' }}>
                <span style={{ fontSize: '1.5rem' }}>{t.emoji ?? '🏋️'}</span>
                <div>
                  <p style={{ fontWeight: 500 }}>{t.name}</p>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '2px' }}>{t.exercises.length} exercise{t.exercises.length !== 1 ? 's' : ''}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
