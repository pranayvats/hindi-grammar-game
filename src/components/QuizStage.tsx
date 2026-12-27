import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Flame,
  ShieldCheck,
  Timer,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AnswerRecord,
  CompetitiveMode,
  GrammarQuestion,
  PublicQuestion,
} from '../types/game';
import { DIFFICULTY_LABELS, MODE_LABELS, TOPIC_MAP } from '../data/topics';
import {
  calculateQuestionPoints,
  formatClock,
  getMultiplierForStreak,
} from '../lib/scoring';
import { gameAudio } from '../lib/audio';

export interface ActiveCompetitiveSession {
  mode: CompetitiveMode;
  nickname: string;
  sessionToken: string | null; // null only if server API is unavailable
  questions: Array<
    PublicQuestion & {
      /** Present ONLY in offline local fallback mode */
      localSource?: GrammarQuestion;
      localCorrectIndex?: 0 | 1 | 2 | 3;
    }
  >;
  isServerSession: boolean;
}

interface QuizStageProps {
  session: ActiveCompetitiveSession;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onFinish: (payload: {
    submittedAnswers: Array<{ questionId: string; selectedIndex: number }>;
    localRecords: AnswerRecord[];
    elapsedMs: number;
  }) => void;
  onAbort: () => void;
}

const TIME_CHALLENGE_DURATION_MS = 60_000;

export function QuizStage({
  session,
  soundEnabled,
  onToggleSound,
  onFinish,
  onAbort,
}: QuizStageProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [submittedAnswers, setSubmittedAnswers] = useState<
    Array<{ questionId: string; selectedIndex: number }>
  >([]);
  const [localRecords, setLocalRecords] = useState<AnswerRecord[]>([]);
  const [localScore, setLocalScore] = useState(0);
  const [localStreak, setLocalStreak] = useState(0);
  const [remainingMs, setRemainingMs] = useState(TIME_CHALLENGE_DURATION_MS);

  const startedAtRef = useRef<number>(Date.now());
  const finishedRef = useRef<boolean>(false);
  const [finishing, setFinishing] = useState(false);
  const lockedRef = useRef(false);
  const answersRef = useRef<Array<{ questionId: string; selectedIndex: number }>>([]);
  const recordsRef = useRef<AnswerRecord[]>([]);
  const advanceTimerRef = useRef<number | null>(null);

  const totalCount =
    session.mode === 'mahayuddh' ? session.questions.length : null;
  const currentQ = session.questions[currentIndex];

  const triggerFinish = useCallback(
    (
      nextSubmitted: Array<{ questionId: string; selectedIndex: number }>,
      nextLocal: AnswerRecord[],
    ) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinishing(true);
      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
      }
      const elapsedMs = Math.min(
        session.mode === 'timeChallenge' ? TIME_CHALLENGE_DURATION_MS : 600_000,
        Math.max(1000, Date.now() - startedAtRef.current),
      );
      onFinish({
        submittedAnswers: nextSubmitted,
        localRecords: nextLocal,
        elapsedMs,
      });
    },
    [onFinish, session.mode],
  );

  // Accurate monotonic timer for 60s Time Challenge
  useEffect(() => {
    if (session.mode !== 'timeChallenge') return;
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      const left = Math.max(0, TIME_CHALLENGE_DURATION_MS - elapsed);
      setRemainingMs(left);
      if (left <= 0 && !finishedRef.current) {
        window.clearInterval(interval);
        triggerFinish(answersRef.current, recordsRef.current);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [session.mode, triggerFinish]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const handleSelect = useCallback(
    (optIdx: number) => {
      if (!currentQ || lockedRef.current || finishedRef.current ||
          !Number.isInteger(optIdx) || optIdx < 0 || optIdx > 3) return;
      if (session.mode === 'timeChallenge' && Date.now() - startedAtRef.current >= TIME_CHALLENGE_DURATION_MS) {
        triggerFinish(answersRef.current, recordsRef.current);
        return;
      }
      lockedRef.current = true;
      setSelectedOpt(optIdx);

      const nextSubmitted = [
        ...answersRef.current,
        { questionId: currentQ.id, selectedIndex: optIdx },
      ];
      answersRef.current = nextSubmitted;
      setSubmittedAnswers(nextSubmitted);

      let nextLocal = localRecords;
      if (currentQ.localSource && currentQ.localCorrectIndex !== undefined) {
        const isCorrect = optIdx === currentQ.localCorrectIndex;
        const nextStreak = isCorrect ? localStreak + 1 : 0;
        const { points, multiplier } = calculateQuestionPoints(
          currentQ.difficulty,
          nextStreak,
          isCorrect,
        );
        setLocalStreak(nextStreak);
        setLocalScore((s) => s + points);
        if (isCorrect) gameAudio.correct();
        else gameAudio.incorrect();

        const rec: AnswerRecord = {
          questionId: currentQ.id,
          topic: currentQ.topic,
          difficulty: currentQ.difficulty,
          prompt: currentQ.prompt,
          selectedOption: currentQ.options[optIdx],
          correctOption: currentQ.options[currentQ.localCorrectIndex],
          isCorrect,
          pointsEarned: points,
          streakAtAnswer: nextStreak,
          multiplierAtAnswer: multiplier,
          explanation: currentQ.localSource.explanation,
        };
        nextLocal = [...localRecords, rec];
        recordsRef.current = nextLocal;
        setLocalRecords(nextLocal);
      } else {
        // Server-authoritative session: keep feedback crisp and neutral until server returns verified results
        gameAudio.click();
      }

      const delay = session.mode === 'timeChallenge' ? 190 : 320;
      advanceTimerRef.current = window.setTimeout(() => {
        if (currentIndex + 1 >= session.questions.length) {
          triggerFinish(nextSubmitted, nextLocal);
        } else {
          setCurrentIndex((prev) => prev + 1);
          setSelectedOpt(null);
          lockedRef.current = false;
        }
      }, delay);
    },
    [
      currentIndex,
      currentQ,
      localRecords,
      localStreak,
      selectedOpt,
      session.isServerSession,
      session.mode,
      session.questions.length,
      submittedAnswers,
      triggerFinish,
    ],
  );

  // Keyboard 1-4 controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedOpt !== null || e.repeat ||
          document.querySelector('[aria-modal="true"]') ||
          (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleSelect(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelect, selectedOpt]);

  const progressRatio =
    session.mode === 'mahayuddh'
      ? (currentIndex + 1) / Math.max(1, session.questions.length)
      : remainingMs / TIME_CHALLENGE_DURATION_MS;

  const isLowTime = session.mode === 'timeChallenge' && remainingMs <= 10_000;

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6 lg:py-7">
      {/* Compact single-row HUD built for 1366x768 laptop fit */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2A3A58] bg-[#121B2E] px-4 py-3">
        <div className="flex items-center gap-4">
          <span className="font-display text-base font-bold text-[#D4A843]">
            {MODE_LABELS[session.mode]}
          </span>
          <span className="text-sm text-[#A8B3C7] tabular-nums">
            {totalCount !== null
              ? `प्रश्न ${Math.min(currentIndex + 1, totalCount)} / ${totalCount}`
              : `उत्तर दिए: ${submittedAnswers.length}`}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {session.mode === 'timeChallenge' ? (
            <div
              className={`flex items-center gap-1.5 font-mono text-lg font-semibold tabular-nums ${
                isLowTime ? 'text-[#E05252]' : 'text-[#F5F1E8]'
              }`}
              aria-live="polite"
            >
              <Timer className="h-4 w-4 text-[#D4A843]" />
              <span>{formatClock(remainingMs)}</span>
            </div>
          ) : session.isServerSession ? (
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#A8B3C7]">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              <span>सर्वर सत्यापित सत्र</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-sm tabular-nums">
              <span className="font-mono font-semibold text-[#F5F1E8]">
                {localScore} अंक
              </span>
              {localStreak >= 2 && (
                <span className="inline-flex items-center gap-1 font-mono text-[#D4A843]">
                  <Flame className="h-4 w-4" />
                  {localStreak} ({getMultiplierForStreak(localStreak)}×)
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#2A3A58] text-[#A8B3C7] hover:text-[#F5F1E8]"
            aria-label={soundEnabled ? 'ध्वनि बंद करें' : 'ध्वनि चालू करें'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-[#D4A843]" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onAbort}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#2A3A58] text-[#A8B3C7] hover:border-[#E05252]/60 hover:text-[#E05252]"
            aria-label="मुकाबला छोड़ें"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress / Countdown Bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#121B2E]">
        <div
          className={`h-full origin-left transition-transform duration-150 ${
            isLowTime ? 'bg-[#E05252]' : 'bg-[#D4A843]'
          }`}
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, progressRatio))})` }}
        />
      </div>

      {/* Active Question Stage */}
      {currentQ && (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentQ.id}-${currentIndex}`}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 rounded-lg border border-[#2A3A58] bg-[#121B2E] p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8B3C7]">
              <span>
                {TOPIC_MAP[currentQ.topic]?.name}
                <span aria-hidden="true"> · </span>
                <strong
                  className={
                    currentQ.difficulty === 'hard'
                      ? 'text-[#E5BC5E]'
                      : 'text-[#F5F1E8]'
                  }
                >
                  {DIFFICULTY_LABELS[currentQ.difficulty]}
                </strong>
                <span aria-hidden="true"> · </span>
                {currentQ.difficulty === 'hard'
                  ? '200 अंक'
                  : currentQ.difficulty === 'medium'
                    ? '150 अंक'
                    : '100 अंक'}
              </span>
              <span>उत्तर के लिए 1–4 दबाएँ</span>
            </div>

            <h2 className="mt-4 font-display text-xl font-bold leading-snug text-[#F5F1E8] sm:text-2xl">
              {currentQ.prompt}
            </h2>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {currentQ.options.map((opt, idx) => {
                const isPicked = selectedOpt === idx;
                let style =
                  'border-[#2A3A58] bg-[#0B1220] text-[#F5F1E8] hover:border-[#D4A843] hover:bg-[#18233A]';

                if (selectedOpt !== null) {
                  if (!session.isServerSession && currentQ.localCorrectIndex !== undefined) {
                    if (idx === currentQ.localCorrectIndex) {
                      style = 'border-[#10B981] bg-[#10B981]/15 text-[#F5F1E8]';
                    } else if (isPicked) {
                      style = 'border-[#E05252] bg-[#E05252]/15 text-[#F5F1E8]';
                    } else {
                      style = 'border-[#2A3A58]/50 bg-[#0B1220]/50 text-[#A8B3C7]';
                    }
                  } else if (isPicked) {
                    style = 'border-[#D4A843] bg-[#D4A843]/15 text-[#F5F1E8]';
                  } else {
                    style = 'border-[#2A3A58]/50 bg-[#0B1220]/50 text-[#A8B3C7]';
                  }
                }

                return (
                  <button
                    key={`${currentQ.id}-opt-${idx}`}
                    type="button"
                    disabled={selectedOpt !== null || finishing}
                    onClick={() => handleSelect(idx)}
                    className={`flex min-h-[60px] items-center gap-3 rounded-md border px-4 py-3 text-left text-base font-medium transition-colors disabled:cursor-default ${style}`}
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-current/30 font-mono text-sm tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {!session.isServerSession &&
                      selectedOpt !== null &&
                      idx === currentQ.localCorrectIndex && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />
                      )}
                    {!session.isServerSession &&
                      selectedOpt !== null &&
                      isPicked &&
                      idx !== currentQ.localCorrectIndex && (
                        <XCircle className="h-5 w-5 shrink-0 text-[#E05252]" />
                      )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      {session.isServerSession && (
        <p className="mt-4 text-center text-xs text-[#A8B3C7]">
          अंतिम स्कोर और विस्तृत व्याख्या मुकाबला समाप्त होने पर सर्वर से प्राप्त होंगी।
        </p>
      )}
      {finishing && (
        <p role="status" className="mt-6 text-center text-[#E5BC5E]">परिणाम तैयार हो रहे हैं…</p>
      )}
    </div>
  );
}

