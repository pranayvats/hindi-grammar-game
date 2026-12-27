import { AnimatePresence, motion } from 'motion/react';
import { Award, X } from 'lucide-react';
import type { AchievementId } from '../types/game';
import { ACHIEVEMENT_MAP } from '../data/achievements';

interface AchievementToastProps {
  achievementId: AchievementId | null;
  onDismiss: () => void;
}

export function AchievementToast({ achievementId, onDismiss }: AchievementToastProps) {
  const def = achievementId ? ACHIEVEMENT_MAP[achievementId] : null;

  return (
    <AnimatePresence>
      {def && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.25 }}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-lg border border-[#D4A843] bg-[#18233A] p-4 shadow-xl"
        >
          <Award className="mt-0.5 h-6 w-6 shrink-0 text-[#D4A843]" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#D4A843]">उपलब्धि अर्जित!</p>
            <p className="font-display text-base font-bold text-[#F5F1E8]">{def.title}</p>
            <p className="mt-0.5 text-xs text-[#A8B3C7]">{def.description}</p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="text-[#A8B3C7] hover:text-[#F5F1E8]"
            aria-label="सूचना बंद करें"
          >
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
