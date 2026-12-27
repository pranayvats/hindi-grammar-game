/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type {
  AchievementId,
  AnswerRecord,
  CompetitiveMode,
  GameMode,
  MatchResult,
  PlayerProgress,
  ScreenRoute,
  TopicId,
} from './types/game';
import { getDefaultEnabledTopics, MODE_LABELS } from './data/topics';
import { getQuestionsByTopics, QUESTION_BY_ID } from './data/questions';
import {
  computeTopicBreakdown,
  permuteOptions,
  selectMahayuddhQuestions,
  shuffleRandom,
} from './lib/scoring';
import {
  loadProgress,
  recordMatchInProgress,
  saveProgress,
} from './lib/storage';
import { gameAudio } from './lib/audio';
import {
  startCompetitiveSession,
  submitCompetitiveSession,
} from './lib/api';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { RulesModal } from './components/RulesModal';
import { CountdownOverlay } from './components/CountdownOverlay';
const PracticeMode = lazy(() => import('./components/PracticeMode').then(m => ({ default: m.PracticeMode })));
import { QuizStage, type ActiveCompetitiveSession } from './components/QuizStage';
const WordMatchingMode = lazy(() => import('./components/WordMatchingMode').then(m => ({ default: m.WordMatchingMode })));
const SentenceFixMode = lazy(() => import('./components/SentenceFixMode').then(m => ({ default: m.SentenceFixMode })));
const ResultsScreen = lazy(() => import('./components/ResultsScreen').then(m => ({ default: m.ResultsScreen })));
const LeaderboardView = lazy(() => import('./components/LeaderboardView').then(m => ({ default: m.LeaderboardView })));
const AchievementsView = lazy(() => import('./components/AchievementsView').then(m => ({ default: m.AchievementsView })));
import { SettingsDrawer } from './components/SettingsDrawer';
import { AchievementToast } from './components/AchievementToast';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [screen, setScreen] = useState<ScreenRoute>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingCompetitiveMode, setPendingCompetitiveMode] = useState<CompetitiveMode | null>(null);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [activeSession, setActiveSession] = useState<ActiveCompetitiveSession | null>(null);
  const [showCountdown, setShowCountdown] = useState(false);
  const [lastResult, setLastResult] = useState<MatchResult | null>(null);
  const [leaderboardMode, setLeaderboardMode] = useState<CompetitiveMode>('mahayuddh');
  const [toastAchievement, setToastAchievement] = useState<AchievementId | null>(null);
  const requestVersion = useRef(0);
  const starting = useRef(false);
  const latestProgress = useRef(progress);
  latestProgress.current = progress;

  // Sync audio preferences
  useEffect(() => {
    gameAudio.configure(progress.soundEnabled, progress.soundVolume);
  }, [progress.soundEnabled, progress.soundVolume]);

  // Auto-dismiss achievement toast
  useEffect(() => {
    if (!toastAchievement) return;
    const t = window.setTimeout(() => setToastAchievement(null), 4200);
    return () => window.clearTimeout(t);
  }, [toastAchievement]);

  const updateProgress = useCallback((next: PlayerProgress) => {
    setProgress(next);
    saveProgress(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    const nextEnabled = !progress.soundEnabled;
    gameAudio.configure(nextEnabled, progress.soundVolume);
    if (nextEnabled) gameAudio.click();
    updateProgress({ ...progress, soundEnabled: nextEnabled });
  }, [progress, updateProgress]);

  const handleUpdateSound = useCallback(
    (enabled: boolean, volume: number) => {
      gameAudio.configure(enabled, volume);
      updateProgress({ ...progress, soundEnabled: enabled, soundVolume: volume });
    },
    [progress, updateProgress],
  );

  const handleToggleTopic = useCallback(
    (topicId: TopicId) => {
      const enabledCount = Object.values(progress.enabledTopics).filter(Boolean).length;
      if (progress.enabledTopics[topicId] && enabledCount <= 1) return;
      updateProgress({
        ...progress,
        enabledTopics: {
          ...progress.enabledTopics,
          [topicId]: !progress.enabledTopics[topicId],
        },
      });
    },
    [progress, updateProgress],
  );

  const cancelPendingSession = useCallback(() => {
    requestVersion.current += 1;
    starting.current = false;
    setSessionLoading(false);
    setPendingCompetitiveMode(null);
  }, []);

  const handleResetAllTopics = useCallback(() => {
    updateProgress({
      ...progress,
      enabledTopics: getDefaultEnabledTopics(),
    });
  }, [progress, updateProgress]);

  const handleNavigate = useCallback((route: ScreenRoute) => {
    requestVersion.current += 1;
    starting.current = false;
    setSessionLoading(false);
    gameAudio.click();
    setPendingCompetitiveMode(null);
    setShowCountdown(false);
    setActiveSession(null);
    setScreen(route);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    gameAudio.click();
    if (mode === 'mahayuddh' || mode === 'timeChallenge') {
      setPendingCompetitiveMode(mode);
      return;
    }
    setScreen(mode);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const finalizeResult = useCallback(
    (base: Omit<MatchResult, 'isNewPersonalBest' | 'previousPersonalBest' | 'unlockedAchievements'>) => {
      const { nextProgress, newlyUnlocked, isNewPB, previousPB } = recordMatchInProgress(
        latestProgress.current,
        base,
      );
      setProgress(nextProgress);

      const full: MatchResult = {
        ...base,
        isNewPersonalBest: isNewPB,
        previousPersonalBest: previousPB,
        unlockedAchievements: newlyUnlocked,
      };
      setLastResult(full);
      setActiveSession(null);
      setScreen('results');

      if (newlyUnlocked.length > 0) {
        gameAudio.achievement();
        setToastAchievement(newlyUnlocked[0]);
      } else {
        gameAudio.matchComplete();
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  const handleStartCompetitive = useCallback(
    async (nickname: string) => {
      if (!pendingCompetitiveMode || starting.current) return;
      starting.current = true;
      const version = ++requestVersion.current;
      const mode = pendingCompetitiveMode;
      setSessionLoading(true);

      const updatedProgress: PlayerProgress = { ...progress, nickname };
      updateProgress(updatedProgress);

      const enabledIds = (Object.entries(progress.enabledTopics) as Array<[TopicId, boolean]>)
        .filter(([, enabled]) => enabled)
        .map(([id]) => id);

      // Attempt secure server-generated session first
      const serverSession = await startCompetitiveSession(mode, enabledIds);
      if (version !== requestVersion.current) return;
      starting.current = false;
      if (serverSession) {
        setActiveSession({
          mode,
          nickname,
          sessionToken: serverSession.sessionToken,
          questions: serverSession.questions.map(q => {
            const localSource = QUESTION_BY_ID[q.id];
            const index = localSource ? q.options.indexOf(localSource.options[localSource.correctIndex]) : -1;
            return { ...q, localSource, localCorrectIndex: index >= 0 ? index as 0 | 1 | 2 | 3 : undefined };
          }),
          isServerSession: true,
        });
      } else {
        // Offline/static preview fallback — never submits unverified scores to leaderboard
        const pool = getQuestionsByTopics(progress.enabledTopics);
        const seed = Math.floor(Math.random() * 1_000_000);
        const rawList =
          mode === 'mahayuddh'
            ? selectMahayuddhQuestions(pool, seed)
            : shuffleRandom(pool).slice(0, 60);
        const questions = rawList.map((q, idx) => {
          const perm = permuteOptions(q, seed, idx);
          return {
            id: q.id,
            topic: q.topic,
            difficulty: q.difficulty,
            prompt: q.prompt,
            options: perm.options,
            localSource: q,
            localCorrectIndex: perm.correctIndex,
          };
        });
        setActiveSession({
          mode,
          nickname,
          sessionToken: null,
          questions,
          isServerSession: false,
        });
      }

      setSessionLoading(false);
      setPendingCompetitiveMode(null);
      setShowCountdown(true);
    },
    [pendingCompetitiveMode, progress, updateProgress],
  );

  const handleCountdownComplete = useCallback(() => {
    setShowCountdown(false);
    if (activeSession) {
      setScreen(activeSession.mode);
    }
  }, [activeSession]);

  const handleFinishCompetitive = useCallback(
    async (payload: {
      submittedAnswers: Array<{ questionId: string; selectedIndex: number }>;
      localRecords: AnswerRecord[];
      elapsedMs: number;
    }) => {
      if (!activeSession) return;
      const version = requestVersion.current;

      if (activeSession.isServerSession && activeSession.sessionToken) {
        const res = await submitCompetitiveSession({
          sessionToken: activeSession.sessionToken,
          nickname: activeSession.nickname,
          answers: payload.submittedAnswers,
          clientReportedTimeMs: payload.elapsedMs,
        });
        if (version !== requestVersion.current) return;

        if (res.ok) {
          const d = res.data;
          finalizeResult({
            mode: activeSession.mode,
            score: d.score,
            correctCount: d.correctCount,
            incorrectCount: d.incorrectCount,
            totalCount: d.totalCount,
            accuracy: d.accuracy,
            highestStreak: d.highestStreak,
            timeTakenMs: d.timeTakenMs,
            leaderboardRank: d.leaderboardRank,
            leaderboardSubmitted: d.savedToLeaderboard,
            leaderboardStatusMessage: d.statusMessage,
            topicBreakdown: d.topicBreakdown,
            answers: d.answers,
            completedAt: new Date().toISOString(),
            isServerValidated: true,
          });
          return;
        }

        // Preserve learning feedback even if the network or verification fails.
        // These local answers never enter the online ranking.
        if (payload.localRecords.length === 0 && payload.submittedAnswers.length > 0) {
          finalizeResult({
            mode: activeSession.mode, score: 0, correctCount: 0,
            incorrectCount: 0, totalCount: 0, accuracy: 0, highestStreak: 0,
            timeTakenMs: payload.elapsedMs, leaderboardRank: null,
            leaderboardSubmitted: false, leaderboardStatusMessage: res.error,
            topicBreakdown: [], answers: [], completedAt: new Date().toISOString(),
            isServerValidated: false,
          });
          return;
        }
      }

      // Offline fallback scoring summary
      const recs = payload.localRecords;
      const correctCount = recs.filter((r) => r.isCorrect).length;
      const score = recs.reduce((s, r) => s + r.pointsEarned, 0);
      const highestStreak = recs.reduce((m, r) => Math.max(m, r.streakAtAnswer), 0);
      const accuracy = recs.length > 0 ? Math.round((correctCount / recs.length) * 100) : 0;

      finalizeResult({
        mode: activeSession.mode,
        score,
        correctCount,
        incorrectCount: recs.length - correctCount,
        totalCount: recs.length,
        accuracy,
        highestStreak,
        timeTakenMs: payload.elapsedMs,
        leaderboardRank: null,
        leaderboardSubmitted: false,
        leaderboardStatusMessage:
          'स्थानीय परिणाम। यह स्कोर ऑनलाइन रैंकिंग में नहीं जोड़ा गया।',
        topicBreakdown: computeTopicBreakdown(recs),
        answers: recs,
        completedAt: new Date().toISOString(),
        isServerValidated: false,
      });
    },
    [activeSession, finalizeResult],
  );

  const handlePracticeRecord = useCallback((_rec: AnswerRecord) => {
    // Individual answers tracked in session and committed on finish
  }, []);

  const handleCompleteNonCompetitive = useCallback(
    (mode: 'practice' | 'wordMatching' | 'sentenceFix', answers: AnswerRecord[], durationMs: number, customScore?: number) => {
      const correctCount = answers.filter((a) => a.isCorrect).length;
      const score = customScore ?? answers.reduce((sum, a) => sum + a.pointsEarned, 0);
      const highestStreak = answers.reduce((max, a) => Math.max(max, a.streakAtAnswer), 0);
      const accuracy = answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0;

      finalizeResult({
        mode,
        score,
        correctCount,
        incorrectCount: answers.length - correctCount,
        totalCount: answers.length,
        accuracy,
        highestStreak,
        timeTakenMs: durationMs,
        leaderboardRank: null,
        leaderboardSubmitted: false,
        leaderboardStatusMessage: null,
        topicBreakdown: computeTopicBreakdown(answers),
        answers,
        completedAt: new Date().toISOString(),
        isServerValidated: false,
      });
    },
    [finalizeResult],
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0B1220] text-[#F5F1E8] jaali-pattern">
        <Header
          currentScreen={screen}
          onNavigate={handleNavigate}
          onOpenSettings={() => {
            gameAudio.click();
            setSettingsOpen(true);
          }}
        />

        <main className="min-h-[calc(100vh-4rem)]" inert={settingsOpen || Boolean(pendingCompetitiveMode) || showCountdown}>
          <Suspense fallback={<p className="p-10 text-center text-[#E5BC5E]" role="status">खेल लोड हो रहा है…</p>}>
          <AnimatePresence mode="wait">
            <motion.div
              key={screen}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {screen === 'home' && (
                <HomeScreen
                  progress={progress}
                  onSelectMode={handleSelectMode}
                  onNavigate={handleNavigate}
                  onToggleSound={handleToggleSound}
                />
              )}

              {screen === 'practice' && (
                <PracticeMode
                  progress={progress}
                  onRecordAnswer={handlePracticeRecord}
                  onCompleteSession={(answers, ms) =>
                    handleCompleteNonCompetitive('practice', answers, ms)
                  }
                  onExitHome={() => handleNavigate('home')}
                />
              )}

              {(screen === 'mahayuddh' || screen === 'timeChallenge') && activeSession && (
                <QuizStage
                  session={activeSession}
                  soundEnabled={progress.soundEnabled}
                  onToggleSound={handleToggleSound}
                  onFinish={handleFinishCompetitive}
                  onAbort={() => handleNavigate('home')}
                />
              )}

              {screen === 'wordMatching' && (
                <WordMatchingMode
                  enabledCategories={(['paryayvachi', 'vilom', 'muhavare'] as const).filter(id => progress.enabledTopics[id])}
                  onComplete={(answers, ms, score) =>
                    handleCompleteNonCompetitive('wordMatching', answers, ms, score)
                  }
                  onExitHome={() => handleNavigate('home')}
                />
              )}

              {screen === 'sentenceFix' && (
                <SentenceFixMode
                  onComplete={(answers, ms) =>
                    handleCompleteNonCompetitive('sentenceFix', answers, ms)
                  }
                  onExitHome={() => handleNavigate('home')}
                />
              )}

              {screen === 'leaderboard' && (
                <LeaderboardView progress={progress} initialMode={leaderboardMode} />
              )}

              {screen === 'achievements' && <AchievementsView progress={progress} />}

              {screen === 'results' && lastResult && (
                <ResultsScreen
                  result={lastResult}
                  onPlayAgain={() => handleSelectMode(lastResult.mode)}
                  onReturnHome={() => handleNavigate('home')}
                  onViewLeaderboard={() => {
                    if (
                      lastResult.mode === 'mahayuddh' ||
                      lastResult.mode === 'timeChallenge'
                    ) {
                      setLeaderboardMode(lastResult.mode);
                    }
                    handleNavigate('leaderboard');
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
          </Suspense>
        </main>

        {/* Pre-match rules & nickname modal */}
        <AnimatePresence>
          {pendingCompetitiveMode && (
            <RulesModal
              mode={pendingCompetitiveMode}
              initialNickname={progress.nickname}
              isLoading={sessionLoading}
              onCancel={cancelPendingSession}
              onConfirm={(nick) => void handleStartCompetitive(nick)}
            />
          )}
        </AnimatePresence>

        {/* 3-2-1-शुरू Countdown */}
        {showCountdown && activeSession && (
          <CountdownOverlay
            modeLabel={MODE_LABELS[activeSession.mode]}
            onComplete={handleCountdownComplete}
          />
        )}

        {/* Settings & Syllabus Drawer */}
        <AnimatePresence>
          {settingsOpen && (
            <SettingsDrawer
              progress={progress}
              onClose={() => setSettingsOpen(false)}
              onUpdateSound={handleUpdateSound}
              onToggleTopic={handleToggleTopic}
              onResetAllTopics={handleResetAllTopics}
            />
          )}
        </AnimatePresence>

        <AchievementToast
          achievementId={toastAchievement}
          onDismiss={() => setToastAchievement(null)}
        />
      </div>
    </MotionConfig>
  );
}

