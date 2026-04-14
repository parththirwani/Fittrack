'use client';
import { useState, useEffect } from 'react';
import type { DiaryEntry } from '@/types';
import { useFitTrackStore } from '@/store/fittrack';
import { motion } from "framer-motion";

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
    <div className="grid grid-cols-3 gap-3 mb-6">
      <StatCard 
        icon="👟" 
        label="Steps" 
        value={steps} 
        placeholder="0" 
        onChange={setSteps} 
        onBlur={() => save('steps', steps)} 
        unit="" 
      />
      <StatCard 
        icon="😴" 
        label="Sleep" 
        value={sleep} 
        placeholder="0" 
        onChange={setSleep} 
        onBlur={() => save('sleepHours', sleep)} 
        unit="h" 
      />
      <StatCard 
        icon="⚖️" 
        label="Weight" 
        value={weight} 
        placeholder="—" 
        onChange={setWeight} 
        onBlur={() => save('bodyWeight', weight)} 
        unit="kg" 
      />
    </div>
  );
}

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  unit: string;
}

function StatCard({ icon, label, value, placeholder, onChange, onBlur, unit }: StatCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="group relative bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-5 
                 hover:border-white/20 hover:bg-white/5 transition-all duration-300 cursor-text"
    >
      {/* Icon */}
      <div className="text-3xl mb-3 transition-transform duration-300 group-hover:scale-110">
        {icon}
      </div>

      {/* Label */}
      <div className="uppercase text-[10px] tracking-[0.075em] font-medium text-[var(--text-muted)] 
                      mb-1 transition-colors group-hover:text-zinc-400">
        {label}
      </div>

      {/* Value Input Area */}
      <div className="flex items-baseline gap-1">
        <input
          type="number"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          className="bg-transparent border-0 p-0 text-3xl font-semibold w-full focus:outline-none 
                     text-white placeholder:text-[var(--text-muted)] 
                     transition-colors focus:text-[var(--accent)]"
        />
        {unit && (
          <span className="text-sm text-[var(--text-muted)] font-medium whitespace-nowrap transition-colors group-hover:text-zinc-400">
            {unit}
          </span>
        )}
      </div>

      {/* Subtle bottom highlight on hover/focus */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-500 to-transparent 
                      scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center" />
    </motion.div>
  );
}