import type {
  AchievementId,
  GameMode,
  MatchResult,
  PlayerProgress,
  TopicId,
} from '../types/game';
import { getDefaultEnabledTopics } from '../data/topics';

const STORAGE_KEY = 'vyakaran_mahayuddh_progress_v1';

export function getDefaultProgress(): PlayerProgress {
  return {
    nickname: '',
    soundEnabled: true,
    soundVolume: 0.6,
    enabledTopics: getDefaultEnabledTopics(),
    personalBests: {
      practice: 0,
      mahayuddh: 0,
      timeChallenge: 0,
      wordMatching: 0,
      sentenceFix: 0,
    },
    unlockedAchievements: {},
    stats: {
      totalQuestionsAnswered: 0,
      totalCorrect: 0,
      practiceQuestionsAnswered: 0,
      mahayuddhMatchesPlayed: 0,
      timeChallengeBestCorrect: 0,
      wordMatchingCompleted: 0,
      bestStreakEver: 0,
      hasHundredPercentMatch: false,
      topicsMastered: {},
    },
  };
}

export function loadProgress(): PlayerProgress {
  const defaults = getDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...defaults,
      ...parsed,
      enabledTopics: {
        ...defaults.enabledTopics,
        ...(parsed.enabledTopics ?? {}),
      },
      personalBests: {
        ...defaults.personalBests,
        ...(parsed.personalBests ?? {}),
      },
      unlockedAchievements: {
        ...(parsed.unlockedAchievements ?? {}),
      },
      stats: {
        ...defaults.stats,
        ...(parsed.stats ?? {}),
        topicsMastered: {
          ...(parsed.stats?.topicsMastered ?? {}),
        },
      },
    };
  } catch {
    return defaults;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota or private-mode errors gracefully
  }
}

export function evaluateAchievements(progress: PlayerProgress): AchievementId[] {
  const newlyUnlocked: AchievementId[] = [];
  const check = (id: AchievementId, condition: boolean) => {
    if (condition && !progress.unlockedAchievements[id]) {
      newlyUnlocked.push(id);
    }
  };

  // व्याकरण विशेषज्ञ: 5+ topics with >= 3 answered and >= 80% accuracy
  const masteredCount = Object.values(progress.stats.topicsMastered).filter(
    (t) => t && t.answered >= 3 && t.correct / t.answered >= 0.8,
  ).length;
  check('vyakaran_visheshagya', masteredCount >= 5);

  // शब्द सम्राट: 3 word matching rounds completed
  check('shabd_samrat', progress.stats.wordMatchingCompleted >= 3);

  // समय विजेता: >= 10 correct answers in a single Time Challenge
  check('samay_vijeta', progress.stats.timeChallengeBestCorrect >= 10);

  // अजेय खिलाड़ी: streak >= 10
  check('ajey_khiladi', progress.stats.bestStreakEver >= 10);

  // अभ्यास वीर: 25+ practice questions answered
  check('abhyas_veer', progress.stats.practiceQuestionsAnswered >= 25);

  // शत-प्रतिशत: 100% accuracy in Mahayuddh or Sentence Fix (5+ questions)
  check('shat_pratishat', progress.stats.hasHundredPercentMatch);

  return newlyUnlocked;
}

export function recordMatchInProgress(
  current: PlayerProgress,
  result: Omit<
    MatchResult,
    'isNewPersonalBest' | 'previousPersonalBest' | 'unlockedAchievements'
  >,
): { nextProgress: PlayerProgress; newlyUnlocked: AchievementId[]; isNewPB: boolean; previousPB: number } {
  const previousPB = current.personalBests[result.mode] ?? 0;
  const isNewPB = result.score > previousPB;

  const nextTopicsMastered = { ...current.stats.topicsMastered };
  for (const ans of result.answers) {
    const prev = nextTopicsMastered[ans.topic] ?? { answered: 0, correct: 0 };
    nextTopicsMastered[ans.topic] = {
      answered: prev.answered + 1,
      correct: prev.correct + (ans.isCorrect ? 1 : 0),
    };
  }

  const nextProgress: PlayerProgress = {
    ...current,
    personalBests: {
      ...current.personalBests,
      [result.mode]: Math.max(previousPB, result.score),
    },
    stats: {
      ...current.stats,
      totalQuestionsAnswered: current.stats.totalQuestionsAnswered + result.totalCount,
      totalCorrect: current.stats.totalCorrect + result.correctCount,
      practiceQuestionsAnswered:
        current.stats.practiceQuestionsAnswered +
        (result.mode === 'practice' ? result.totalCount : 0),
      mahayuddhMatchesPlayed:
        current.stats.mahayuddhMatchesPlayed + (result.mode === 'mahayuddh' ? 1 : 0),
      timeChallengeBestCorrect: Math.max(
        current.stats.timeChallengeBestCorrect,
        result.mode === 'timeChallenge' ? result.correctCount : 0,
      ),
      wordMatchingCompleted:
        current.stats.wordMatchingCompleted +
        (result.mode === 'wordMatching' && result.correctCount > 0 ? 1 : 0),
      bestStreakEver: Math.max(current.stats.bestStreakEver, result.highestStreak),
      hasHundredPercentMatch:
        current.stats.hasHundredPercentMatch ||
        ((result.mode === 'mahayuddh' || result.mode === 'sentenceFix') &&
          result.totalCount >= 5 &&
          result.correctCount === result.totalCount),
      topicsMastered: nextTopicsMastered,
    },
  };

  const newlyUnlocked = evaluateAchievements(nextProgress);
  const now = new Date().toISOString();
  const unlockedMap = { ...nextProgress.unlockedAchievements };
  for (const id of newlyUnlocked) {
    unlockedMap[id] = now;
  }
  nextProgress.unlockedAchievements = unlockedMap;

  saveProgress(nextProgress);
  return { nextProgress, newlyUnlocked, isNewPB, previousPB };
}

export function getEnabledTopicCount(enabledTopics: Record<TopicId, boolean>): number {
  return Object.values(enabledTopics).filter(Boolean).length;
}

export function getModePersonalBest(progress: PlayerProgress, mode: GameMode): number {
  return progress.personalBests[mode] ?? 0;
}
