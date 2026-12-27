import { Award, BookOpen, CheckCircle2, Crown, Flame, Lock, Target, Timer } from 'lucide-react';
import { motion } from 'motion/react';
import type { AchievementDef, PlayerProgress } from '../types/game';
import { ACHIEVEMENTS } from '../data/achievements';

interface AchievementsViewProps {
  progress: PlayerProgress;
}

const ICONS: Record<AchievementDef['icon'], typeof Award> = {
  Award,
  BookOpen,
  Timer,
  Flame,
  Target,
  Crown,
};

function getProgressHint(achId: AchievementDef['id'], progress: PlayerProgress): string {
  switch (achId) {
    case 'vyakaran_visheshagya': {
      const mastered = Object.values(progress.stats.topicsMastered).filter(
        (t) => t && t.answered >= 3 && t.correct / t.answered >= 0.8,
      ).length;
      return `${Math.min(5, mastered)} / 5 विषय`;
    }
    case 'shabd_samrat':
      return `${Math.min(3, progress.stats.wordMatchingCompleted)} / 3 दौर`;
    case 'samay_vijeta':
      return `${Math.min(10, progress.stats.timeChallengeBestCorrect)} / 10 सही`;
    case 'ajey_khiladi':
      return `${Math.min(10, progress.stats.bestStreakEver)} / 10 श्रृंखला`;
    case 'abhyas_veer':
      return `${Math.min(25, progress.stats.practiceQuestionsAnswered)} / 25 प्रश्न`;
    case 'shat_pratishat':
      return progress.stats.hasHundredPercentMatch ? 'पूर्ण' : '0 / 1 मैच';
  }
}

export function AchievementsView({ progress }: AchievementsViewProps) {
  const unlockedCount = Object.keys(progress.unlockedAchievements).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="border-b border-[#2A3A58] pb-5">
        <p className="text-xs font-medium text-[#D4A843] tabular-nums">
          अर्जित उपलब्धियाँ · {unlockedCount} / {ACHIEVEMENTS.length}
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#F5F1E8]">
          उपलब्धियाँ
        </h1>
        <p className="mt-1 text-sm text-[#A8B3C7]">
          निरंतर अभ्यास और उत्कृष्ट प्रदर्शन से ये सभी सम्मान अर्जित करें।
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((ach, idx) => {
          const Icon = ICONS[ach.icon];
          const unlockedAt = progress.unlockedAchievements[ach.id];
          const isUnlocked = Boolean(unlockedAt);

          return (
            <motion.div
              key={ach.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`flex flex-col justify-between rounded-lg border p-6 ${
                isUnlocked
                  ? 'border-[#D4A843]/70 bg-[#18233A]'
                  : 'border-[#2A3A58] bg-[#121B2E]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <Icon
                    className={`h-6 w-6 ${isUnlocked ? 'text-[#D4A843]' : 'text-[#A8B3C7]'}`}
                  />
                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981]">
                      <CheckCircle2 className="h-4 w-4" />
                      अर्जित
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-[#A8B3C7]">
                      <Lock className="h-3.5 w-3.5" />
                      लॉक्ड
                    </span>
                  )}
                </div>

                <h2 className="mt-4 font-display text-xl font-bold text-[#F5F1E8]">
                  {ach.title}
                </h2>
                <p className="mt-1.5 text-sm text-[#A8B3C7]">{ach.description}</p>
              </div>

              <div className="mt-5 border-t border-[#2A3A58] pt-3">
                <p className="text-xs text-[#A8B3C7]">{ach.criteriaText}</p>
                <p className="mt-1 font-mono text-xs font-semibold text-[#D4A843] tabular-nums">
                  {isUnlocked && unlockedAt
                    ? `तिथि: ${new Date(unlockedAt).toLocaleDateString('hi-IN')}`
                    : `प्रगति: ${getProgressHint(ach.id, progress)}`}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
