import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  BookOpen,
  RotateCcw,
} from 'lucide-react';
import type { AnswerRecord, GrammarQuestion, PlayerProgress, TopicId } from '../types/game';
import { DIFFICULTY_LABELS, TOPIC_MAP, TOPICS } from '../data/topics';
import { ALL_QUESTIONS, QUESTION_BANK_BY_TOPIC } from '../data/questions';
import { calculateQuestionPoints, permuteOptions, shuffleRandom } from '../lib/scoring';
import { gameAudio } from '../lib/audio';

interface PracticeModeProps {
  progress: PlayerProgress;
  onRecordAnswer: (record: AnswerRecord) => void;
  onCompleteSession: (answers: AnswerRecord[], durationMs: number) => void;
  onExitHome: () => void;
}

interface PreparedQuestion {
  original: GrammarQuestion;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export function PracticeMode({
  progress,
  onRecordAnswer,
  onCompleteSession,
  onExitHome,
}: PracticeModeProps) {
  const [selectedTopic, setSelectedTopic] = useState<TopicId | 'all' | null>(null);
  const [queue, setQueue] = useState<PreparedQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [sessionAnswers, setSessionAnswers] = useState<AnswerRecord[]>([]);
  const [startedAt, setStartedAt] = useState<number>(Date.now());

  const startTopic = useCallback(
    (topic: TopicId | 'all') => {
      gameAudio.click();
      const raw =
        topic === 'all'
          ? ALL_QUESTIONS.filter((q) => progress.enabledTopics[q.topic])
          : QUESTION_BANK_BY_TOPIC[topic];
      const source = raw.length > 0 ? raw : ALL_QUESTIONS;
      const seed = Math.floor(Math.random() * 1_000_000);
      const prepared = shuffleRandom(source).map((q, idx) => {
        const perm = permuteOptions(q, seed, idx);
        return {
          original: q,
          options: perm.options,
          correctIndex: perm.correctIndex,
        };
      });
      setSelectedTopic(topic);
      setQueue(prepared);
      setCurrentIndex(0);
      setPickedIndex(null);
      setStreak(0);
      setSessionAnswers([]);
      setStartedAt(Date.now());
    },
    [progress.enabledTopics],
  );

  const currentQ = queue[currentIndex];
  const answeredCount = sessionAnswers.length;
  const correctCount = sessionAnswers.filter((a) => a.isCorrect).length;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (!currentQ || pickedIndex !== null) return;
      setPickedIndex(optIdx);
      const isCorrect = optIdx === currentQ.correctIndex;
      const nextStreak = isCorrect ? streak + 1 : 0;
      setStreak(nextStreak);
      const { points, multiplier } = calculateQuestionPoints(
        currentQ.original.difficulty,
        nextStreak,
        isCorrect,
      );

      if (isCorrect) {
        gameAudio.correct();
      } else {
        gameAudio.incorrect();
      }

      const record: AnswerRecord = {
        questionId: currentQ.original.id,
        topic: currentQ.original.topic,
        difficulty: currentQ.original.difficulty,
        prompt: currentQ.original.prompt,
        selectedOption: currentQ.options[optIdx],
        correctOption: currentQ.options[currentQ.correctIndex],
        isCorrect,
        pointsEarned: points,
        streakAtAnswer: nextStreak,
        multiplierAtAnswer: multiplier,
        explanation: currentQ.original.explanation,
      };
      setSessionAnswers((prev) => [...prev, record]);
      onRecordAnswer(record);
    },
    [currentQ, onRecordAnswer, pickedIndex, streak],
  );

  const handleNext = useCallback(() => {
    gameAudio.click();
    if (currentIndex + 1 < queue.length) {
      setCurrentIndex((prev) => prev + 1);
      setPickedIndex(null);
    } else if (selectedTopic) {
      // Loop endlessly with reshuffled order for unlimited practice
      const seed = Math.floor(Math.random() * 1_000_000);
      const reshuffled = shuffleRandom(queue.map((q) => q.original)).map((q, idx) => {
        const perm = permuteOptions(q, seed, idx);
        return { original: q, options: perm.options, correctIndex: perm.correctIndex };
      });
      setQueue(reshuffled);
      setCurrentIndex(0);
      setPickedIndex(null);
    }
  }, [currentIndex, queue, selectedTopic]);

  // Keyboard support: 1-4 selects option, Enter advances
  useEffect(() => {
    if (!selectedTopic || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || document.querySelector('[aria-modal="true"]') ||
          (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
      if (pickedIndex === null && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleSelectOption(Number(e.key) - 1);
      } else if (pickedIndex !== null && (e.key === 'Enter' || e.key === ' ') &&
          !(e.target instanceof HTMLButtonElement && !e.target.disabled)) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQ, handleNext, handleSelectOption, pickedIndex, selectedTopic]);

  // Topic selection view
  if (!selectedTopic) {
    const enabledTopics = TOPICS.filter((t) => progress.enabledTopics[t.id]);
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2A3A58] pb-5">
          <div>
            <button
              type="button"
              onClick={onExitHome}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A8B3C7] hover:text-[#D4A843]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>मुख्य पृष्ठ पर लौटें</span>
            </button>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#F5F1E8]">
              अभ्यास मोड
            </h1>
            <p className="mt-1 text-base text-[#A8B3C7]">
              कोई भी व्याकरण विषय चुनें। कोई समय सीमा नहीं — हर उत्तर के साथ स्पष्ट व्याख्या।
            </p>
          </div>
          <button
            type="button"
            onClick={() => startTopic('all')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#D4A843] px-5 py-2.5 text-sm font-bold text-[#0B1220] hover:bg-[#E5BC5E]"
          >
            <BookOpen className="h-4 w-4" />
            <span>मिश्रित अभ्यास शुरू करें</span>
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {enabledTopics.map((topic) => {
            const mastered = progress.stats.topicsMastered[topic.id];
            const topicAcc =
              mastered && mastered.answered > 0
                ? Math.round((mastered.correct / mastered.answered) * 100)
                : null;
            const totalInBank = QUESTION_BANK_BY_TOPIC[topic.id].length;

            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => startTopic(topic.id)}
                className="group flex flex-col justify-between rounded-lg border border-[#2A3A58] bg-[#121B2E] p-5 text-left transition-colors hover:border-[#D4A843]/70 hover:bg-[#18233A]"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#A8B3C7]">
                    <span className="tabular-nums">{totalInBank} प्रश्न</span>
                    <span className="tabular-nums text-[#D4A843]">
                      {topicAcc !== null ? `सटीकता: ${topicAcc}%` : 'नया विषय'}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#F5F1E8]">
                    {topic.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#A8B3C7]">{topic.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#2A3A58] pt-3 text-xs font-semibold text-[#D4A843]">
                  <span>अभ्यास शुरू करें</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
      {/* Top practice HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A3A58] pb-4">
        <button
          type="button"
          onClick={() => sessionAnswers.length ? onCompleteSession(sessionAnswers, Date.now() - startedAt) : setSelectedTopic(null)}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#A8B3C7] hover:text-[#D4A843]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>विषय बदलें</span>
        </button>

        <div className="flex items-center gap-4 text-sm text-[#A8B3C7] tabular-nums">
          <span>
            विषय: <strong className="text-[#F5F1E8]">{selectedTopic === 'all' ? 'मिश्रित' : TOPIC_MAP[selectedTopic].name}</strong>
          </span>
          <span>
            सही: <strong className="text-[#10B981]">{correctCount}/{answeredCount}</strong>
          </span>
          <span>
            सटीकता: <strong className="text-[#D4A843]">{accuracy}%</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (sessionAnswers.length > 0) {
              onCompleteSession(sessionAnswers, Date.now() - startedAt);
            } else {
              onExitHome();
            }
          }}
          className="min-h-[40px] rounded-md border border-[#2A3A58] bg-[#121B2E] px-3.5 text-sm font-semibold text-[#F5F1E8] hover:border-[#D4A843]/70"
        >
          {sessionAnswers.length > 0 ? 'परिणाम देखें' : 'बाहर निकलें'}
        </button>
      </div>

      {/* Progress bar */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#121B2E]">
        <div
          className="h-full bg-[#D4A843] transition-transform duration-300 origin-left"
          style={{
            transform: `scaleX(${queue.length > 0 ? (currentIndex + 1) / queue.length : 0})`,
          }}
        />
      </div>

      {/* Question Card */}
      {currentQ && (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentQ.original.id}-${currentIndex}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="mt-6 rounded-lg border border-[#2A3A58] bg-[#121B2E] p-6 sm:p-8"
          >
            <div className="flex items-center justify-between text-xs text-[#A8B3C7]">
              <span>
                {TOPIC_MAP[currentQ.original.topic].name}
                <span aria-hidden="true"> · </span>
                {DIFFICULTY_LABELS[currentQ.original.difficulty]}
              </span>
              <span className="font-mono tabular-nums">
                प्रश्न {currentIndex + 1} / {queue.length}
              </span>
            </div>

            <h2 className="mt-4 font-display text-xl font-bold leading-snug text-[#F5F1E8] sm:text-2xl">
              {currentQ.original.prompt}
            </h2>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {currentQ.options.map((opt, idx) => {
                const isPicked = pickedIndex === idx;
                const isCorrectOpt = idx === currentQ.correctIndex;
                let btnStyle =
                  'border-[#2A3A58] bg-[#0B1220] text-[#F5F1E8] hover:border-[#D4A843]/70 hover:bg-[#18233A]';

                if (pickedIndex !== null) {
                  if (isCorrectOpt) {
                    btnStyle = 'border-[#10B981] bg-[#10B981]/15 text-[#F5F1E8]';
                  } else if (isPicked && !isCorrectOpt) {
                    btnStyle = 'border-[#E05252] bg-[#E05252]/15 text-[#F5F1E8]';
                  } else {
                    btnStyle = 'border-[#2A3A58]/60 bg-[#0B1220]/60 text-[#A8B3C7]';
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={pickedIndex !== null}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex min-h-[56px] items-center gap-3 rounded-md border px-4 py-3 text-left text-base font-medium transition-colors disabled:cursor-default ${btnStyle}`}
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-current/30 font-mono text-xs tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {pickedIndex !== null && isCorrectOpt && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />
                    )}
                    {pickedIndex !== null && isPicked && !isCorrectOpt && (
                      <XCircle className="h-5 w-5 shrink-0 text-[#E05252]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Explanation */}
            {pickedIndex !== null && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-6 rounded-md border p-4 ${
                  pickedIndex === currentQ.correctIndex
                    ? 'border-[#10B981]/50 bg-[#10B981]/10'
                    : 'border-[#E05252]/50 bg-[#E05252]/10'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold">
                  {pickedIndex === currentQ.correctIndex ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                      <span className="text-[#10B981]">सही उत्तर!</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-[#E05252]" />
                      <span className="text-[#E05252]">
                        गलत उत्तर — सही उत्तर: {currentQ.options[currentQ.correctIndex]}
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#F5F1E8]">
                  {currentQ.original.explanation}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => startTopic(selectedTopic)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#A8B3C7] hover:text-[#F5F1E8]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>नए क्रम में फिर से</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#D4A843] px-5 py-2 text-sm font-bold text-[#0B1220] hover:bg-[#E5BC5E]"
                  >
                    <span>अगला प्रश्न</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

