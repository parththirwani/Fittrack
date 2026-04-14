'use client';
import { useFitTrackStore } from '@/store/fittrack';
import { motion } from "framer-motion";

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
      {/* Backdrop */}
      <div 
        onClick={onClose} 
        className="fixed inset-0 bg-black/70 backdrop-blur-md z-[200]"
      />

      {/* Modal */}
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 280 }}
        className="fixed bottom-0 left-0 right-0 bg-[var(--bg-surface)] border-t border-[var(--border)] 
                   rounded-t-[2rem] z-[201] max-h-[75dvh] overflow-hidden flex flex-col"
      >
        <div className="p-6 pb-8 flex-1 overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-white">Select Workout</h2>
            <button
              onClick={onClose}
              className="w-11 h-11 flex items-center justify-center text-2xl text-[var(--text-muted)] 
                         hover:text-white hover:bg-white/10 active:bg-white/5 rounded-full 
                         transition-all duration-200"
            >
              ✕
            </button>
          </div>

          {templates.length === 0 ? (
            <div className="text-center text-[var(--text-muted)] py-12">
              <p className="mb-2 text-lg">No workout templates yet.</p>
              <p className="text-sm">Create one in the Workouts tab first.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {templates.map((t) => (
                <motion.button
                  key={t.id}
                  onClick={() => handleSelect(t.id)}
                  whileHover={{ scale: 1.015, y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  className="group w-full flex items-center gap-4 p-5 rounded-2xl border border-[var(--border)] 
                             bg-[var(--bg-card)] hover:bg-white/5 hover:border-white/20 
                             active:bg-white/10 transition-all duration-300 text-left"
                >
                  {/* Emoji/Icon */}
                  <div className="w-12 h-12 flex items-center justify-center text-4xl bg-white/5 rounded-xl 
                                group-hover:bg-white/10 group-hover:scale-110 transition-all duration-300">
                    {t.emoji ?? '🏋️'}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white text-[17px] group-hover:text-white transition-colors">
                      {t.name}
                    </p>
                    <p className="text-sm text-[var(--text-muted)] mt-0.5 group-hover:text-zinc-400 transition-colors">
                      {t.exercises.length} exercise{t.exercises.length !== 1 ? 's' : ''}
                    </p>
                  </div>

                  {/* Arrow indicator */}
                  <div className="opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-2 group-hover:translate-x-0">
                    <svg 
                      xmlns="http://www.w3.org/2000/svg" 
                      className="w-5 h-5 text-indigo-400" 
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7-7 7" />
                    </svg>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}