'use client';

import { useState, useEffect } from 'react';
import type { DiaryEntry } from '@/types';
import { useFitTrackStore } from '@/store/fittrack';

interface Props {
  date: string;
  entry?: DiaryEntry;
}

export function DailyStats({ date, entry }: Props) {
  const updateDiaryEntry = useFitTrackStore((s) => s.updateDiaryEntry);
  const [steps, setSteps] = useState('');
  const [sleep, setSleep] = useState('');
  const [weight, setWeight] = useState('');

  useEffect(() => {
    setSteps(entry?.steps?.toString() ?? '');
    setSleep(entry?.sleepHours?.toString() ?? '');
    setWeight(entry?.bodyWeight?.toString() ?? '');
  }, [entry, date]);

  const save = (field: 'steps' | 'sleepHours' | 'bodyWeight', value: string) => {
    const num = parseFloat(value);
    if (isNaN(num) && value !== '') return;
    updateDiaryEntry(date, { [field]: value === '' ? undefined : num });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
      <StatCard icon="👟" label="Steps" value={steps} placeholder="0" onChange={setSteps} onBlur={() => save('steps', steps)} unit="" />
      <StatCard icon="😴" label="Sleep" value={sleep} placeholder="0" onChange={setSleep} onBlur={() => save('sleepHours', sleep)} unit="h" />
      <StatCard icon="⚖️" label="Weight" value={weight} placeholder="—" onChange={setWeight} onBlur={() => save('bodyWeight', weight)} unit="kg" />
    </div>
  );
}

interface StatCardProps {
  icon: string; label: string; value: string; placeholder: string;
  onChange: (v: string) => void; onBlur: () => void; unit: string;
}

function StatCard({ icon, label, value, placeholder, onChange, onBlur, unit }: StatCardProps) {
  return (
    <div className="card" style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <span style={{ fontSize: '1.25rem' }}>{icon}</span>
      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '2px' }}>
        <input
          type="number"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          style={{ background: 'transparent', border: 'none', padding: 0, fontSize: '1.25rem', fontWeight: 600, width: '100%', color: value ? 'var(--accent)' : 'var(--text-muted)' }}
        />
        {unit && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{unit}</span>}
      </div>
    </div>
  );
}
