'use client';

import { useState } from 'react';
import { useFitTrackStore } from '@/store/fittrack';
import type { WorkoutTemplate, ExerciseTemplate } from '@/types';
import { generateId } from '@/lib/utils';

const EMOJIS = ['🏋️', '💪', '🦵', '🧘', '🏃', '🤸', '🚴', '🥊', '🏊'];

export default function WorkoutBuilderPage() {
  const templates = useFitTrackStore((s) => s.templates);
  const addTemplate = useFitTrackStore((s) => s.addTemplate);
  const deleteTemplate = useFitTrackStore((s) => s.deleteTemplate);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);

  const selected = templates.find((t) => t.id === selectedId);

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1>Workouts</h1>
        <button onClick={() => { setShowNew(true); setSelectedId(null); }} className="btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>
          + New
        </button>
      </div>

      {!selected && !showNew && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {templates.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem 1rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>💪</div>
              <p style={{ fontWeight: 500, marginBottom: '0.25rem' }}>No workouts yet</p>
              <p style={{ fontSize: '0.875rem' }}>Create your first workout template.</p>
            </div>
          )}
          {templates.map((t) => (
            <div key={t.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <button onClick={() => setSelectedId(t.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', flex: 1, textAlign: 'left' }}>
                <span style={{ fontSize: '1.5rem' }}>{t.emoji ?? '🏋️'}</span>
                <div>
                  <p style={{ fontWeight: 500 }}>{t.name}</p>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {t.exercises.length} exercise{t.exercises.length !== 1 ? 's' : ''}
                    {t.exercises.length > 0 && ` • ${t.exercises.map((e) => e.name).slice(0, 2).join(', ')}${t.exercises.length > 2 ? '...' : ''}`}
                  </p>
                </div>
              </button>
              <button onClick={() => deleteTemplate(t.id)} style={{ color: 'var(--danger)', padding: '4px 8px', fontSize: '1rem' }}>✕</button>
            </div>
          ))}
        </div>
      )}

      {showNew && (
        <NewTemplateForm
          onCancel={() => setShowNew(false)}
          onCreate={(t) => { addTemplate(t).then((created) => { setShowNew(false); setSelectedId(created.id); }); }}
        />
      )}

      {selected && <TemplateEditor template={selected} onBack={() => setSelectedId(null)} />}
    </div>
  );
}

function NewTemplateForm({ onCancel, onCreate }: { onCancel: () => void; onCreate: (t: Omit<WorkoutTemplate, 'id' | 'createdAt' | 'updatedAt'>) => void }) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🏋️');
  const submit = () => { if (!name.trim()) return; onCreate({ name: name.trim(), emoji, exercises: [] }); };

  return (
    <div className="card fade-in">
      <h2 style={{ marginBottom: '1rem' }}>New Workout</h2>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {EMOJIS.map((e) => (
          <button key={e} onClick={() => setEmoji(e)} style={{ fontSize: '1.5rem', padding: '4px', borderRadius: '8px', border: `2px solid ${emoji === e ? 'var(--accent)' : 'transparent'}`, background: emoji === e ? 'var(--accent-subtle)' : 'transparent' }}>{e}</button>
        ))}
      </div>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Push Day, Legs, Full Body" onKeyDown={(e) => e.key === 'Enter' && submit()} autoFocus style={{ marginBottom: '1rem' }} />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button onClick={onCancel} className="btn-ghost" style={{ flex: 1 }}>Cancel</button>
        <button onClick={submit} className="btn-primary" style={{ flex: 2 }}>Create Workout</button>
      </div>
    </div>
  );
}

function TemplateEditor({ template, onBack }: { template: WorkoutTemplate; onBack: () => void }) {
  const addExercise = useFitTrackStore((s) => s.addExerciseToTemplate);
  const removeExercise = useFitTrackStore((s) => s.removeExerciseFromTemplate);
  const updateExercise = useFitTrackStore((s) => s.updateExerciseInTemplate);
  const updateTemplate = useFitTrackStore((s) => s.updateTemplate);
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [editName, setEditName] = useState(false);
  const [nameVal, setNameVal] = useState(template.name);

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <button onClick={onBack} className="btn-ghost" style={{ padding: '0.5rem 0.875rem' }}>← Back</button>
        <span style={{ fontSize: '1.5rem' }}>{template.emoji}</span>
        {editName ? (
          <input value={nameVal} onChange={(e) => setNameVal(e.target.value)} onBlur={() => { if (nameVal.trim()) updateTemplate(template.id, { name: nameVal.trim() }); setEditName(false); }} autoFocus style={{ fontWeight: 600, fontSize: '1.1rem', flex: 1 }} />
        ) : (
          <h2 style={{ cursor: 'text', flex: 1 }} onClick={() => setEditName(true)}>{template.name}</h2>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
        {template.exercises.map((ex) => (
          <ExerciseCard key={ex.id} exercise={ex} onUpdate={(updates) => updateExercise(template.id, ex.id, updates)} onRemove={() => removeExercise(template.id, ex.id)} />
        ))}
      </div>

      {showAddExercise ? (
        <AddExerciseForm onAdd={(ex) => { addExercise(template.id, ex); setShowAddExercise(false); }} onCancel={() => setShowAddExercise(false)} />
      ) : (
        <button onClick={() => setShowAddExercise(true)} className="btn-ghost" style={{ width: '100%', justifyContent: 'center' }}>+ Add Exercise</button>
      )}
    </div>
  );
}

function ExerciseCard({ exercise, onUpdate, onRemove }: { exercise: ExerciseTemplate; onUpdate: (updates: Partial<ExerciseTemplate>) => void; onRemove: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const defaultWeight = exercise.defaultSets[0]?.weight ?? 0;
  const defaultReps = exercise.defaultSets[0]?.reps ?? 8;
  const sets = exercise.defaultSets.length;

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', cursor: 'pointer' }} onClick={() => setExpanded((e) => !e)}>
        <div>
          <p style={{ fontWeight: 500 }}>{exercise.name}</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>{sets} × {defaultReps} reps @ {defaultWeight}kg</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button onClick={(e) => { e.stopPropagation(); onRemove(); }} style={{ color: 'var(--danger)', padding: '4px 8px' }}>✕</button>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '0.875rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <input defaultValue={exercise.name} onBlur={(e) => onUpdate({ name: e.target.value })} placeholder="Exercise name" style={{ fontWeight: 500 }} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
            <NumberField label="Sets" value={exercise.defaultSets.length} onChange={(v) => { const count = Math.max(1, v); onUpdate({ defaultSets: Array.from({ length: count }, (_, i) => ({ reps: exercise.defaultSets[i]?.reps ?? defaultReps, weight: exercise.defaultSets[i]?.weight ?? defaultWeight })) }); }} />
            <NumberField label="Reps" value={defaultReps} onChange={(v) => onUpdate({ defaultSets: exercise.defaultSets.map((s) => ({ ...s, reps: v })) })} />
            <NumberField label="Weight (kg)" value={defaultWeight} onChange={(v) => onUpdate({ defaultSets: exercise.defaultSets.map((s) => ({ ...s, weight: v })) })} />
          </div>
        </div>
      )}
    </div>
  );
}

function AddExerciseForm({ onAdd, onCancel }: { onAdd: (ex: Omit<ExerciseTemplate, 'id'>) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState(8);
  const [weight, setWeight] = useState(60);
  const submit = () => { if (!name.trim()) return; onAdd({ name: name.trim(), defaultSets: Array.from({ length: sets }, () => ({ reps, weight })) }); };

  return (
    <div className="card fade-in">
      <h3 style={{ marginBottom: '1rem' }}>Add Exercise</h3>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bench Press" autoFocus style={{ marginBottom: '0.75rem' }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
        <NumberField label="Sets" value={sets} onChange={setSets} />
        <NumberField label="Reps" value={reps} onChange={setReps} />
        <NumberField label="kg" value={weight} onChange={setWeight} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button onClick={onCancel} className="btn-ghost" style={{ flex: 1 }}>Cancel</button>
        <button onClick={submit} className="btn-primary" style={{ flex: 2 }}>Add</button>
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
      <input type="number" value={value} onChange={(e) => onChange(parseFloat(e.target.value) || 0)} style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontWeight: 600 }} />
    </div>
  );
}
