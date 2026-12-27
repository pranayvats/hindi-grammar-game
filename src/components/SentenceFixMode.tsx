import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import type { AnswerRecord, GrammarQuestion } from '../types/game';
import { getSentenceFixQuestions } from '../data/questions';
import { DIFFICULTY_LABELS } from '../data/topics';
import { calculateQuestionPoints, permuteOptions, shuffleRandom } from '../lib/scoring';
import { gameAudio } from '../lib/audio';

interface SentenceFixModeProps {
  onComplete: (answers: AnswerRecord[], durationMs: number) => void;
  onExitHome: () => void;
}

function renderHighlightedSentence(sentence: string, segment?: string, className = '') {
  if (!segment || !sentence.includes(segment)) {
    return <span>{sentence}</span>;
  }
  const idx = sentence.indexOf(segment);
  const before = sentence.slice(0, idx);
  const after = sentence.slice(idx + segment.length);
  return (
    <>
      <span>{before}</span>
      <mark className={`rounded px-1.5 py-0.5 font-semibold ${className}`}>
        {segment}
      </mark>
      <span>{after}</span>
    </>
  );
}

export function SentenceFixMode({ onComplete, onExitHome }: SentenceFixModeProps) {
  const prepared = useMemo(() => {
    const seed = Math.floor(Math.random() * 1_000_000);
    return shuffleRandom(getSentenceFixQuestions()).map((q: GrammarQuestion, idx) => {
      const perm = permuteOptions(q, seed, idx);
      return {
        original: q,
        options: perm.options,
        correctIndex: perm.correctIndex,
      };
    });
  }, []);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [startedAt] = useState<number>(Date.now());

  const currentQ = prepared[currentIndex];
  const correctSentence = currentQ ? currentQ.options[currentQ.correctIndex] : '';

  const handleSelect = useCallback(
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
      if (isCorrect) gameAudio.correct();
      else gameAudio.incorrect();

      const rec: AnswerRecord = {
        questionId: currentQ.original.id,
        topic: 'vakyaShuddhi',
        difficulty: currentQ.original.difficulty,
        prompt: currentQ.original.incorrectSentence || currentQ.original.prompt,
        selectedOption: currentQ.options[optIdx],
        correctOption: correctSentence,
        isCorrect,
        pointsEarned: points,
        streakAtAnswer: nextStreak,
        multiplierAtAnswer: multiplier,
        explanation: currentQ.original.explanation,
      };
      setRecords((prev) => [...prev, rec]);
    },
    [correctSentence, currentQ, pickedIndex, streak],
  );

  const handleNext = useCallback(() => {
    gameAudio.click();
    if (currentIndex + 1 >= prepared.length) {
      onComplete(records, Date.now() - startedAt);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setPickedIndex(null);
    }
  }, [currentIndex, onComplete, prepared.length, records, startedAt]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || document.querySelector('[aria-modal="true"]') ||
          (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
      if (pickedIndex === null && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleSelect(Number(e.key) - 1);
      } else if (pickedIndex !== null && (e.key === 'Enter' || e.key === ' ') &&
          !(e.target instanceof HTMLButtonElement && !e.target.disabled)) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handleSelect, pickedIndex]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A3A58] pb-4">
        <button
          type="button"
          onClick={onExitHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A8B3C7] hover:text-[#D4A843]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>मुख्य पृष्ठ पर लौटें</span>
        </button>
        <div className="text-sm text-[#A8B3C7] tabular-nums">
          वाक्य सुधार · प्रश्न {currentIndex + 1} / {prepared.length}
        </div>
      </div>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#121B2E]">
        <div
          className="h-full origin-left bg-[#D4A843] transition-transform duration-300"
          style={{ transform: `scaleX(${(currentIndex + 1) / prepared.length})` }}
        />
      </div>

      {currentQ && (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQ.original.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-6 rounded-lg border border-[#2A3A58] bg-[#121B2E] p-6 sm:p-8"
          >
            <p className="text-xs font-medium text-[#D4A843]">
              अशुद्ध वाक्य पहचानिए और शुद्ध रूप चुनिए · {DIFFICULTY_LABELS[currentQ.original.difficulty]}
            </p>

            {/* Incorrect sentence display */}
            <div className="mt-4 rounded-md border border-[#E05252]/40 bg-[#0B1220] p-4">
              <div className="text-xs text-[#E05252]">अशुद्ध वाक्य</div>
              <p className="mt-1 font-display text-xl font-semibold text-[#F5F1E8] sm:text-2xl">
                {pickedIndex !== null
                  ? renderHighlightedSentence(
                      currentQ.original.incorrectSentence || '',
                      currentQ.original.originalWrongSegment,
                      'bg-[#E05252]/25 text-[#FCA5A5] line-through decoration-[#E05252]',
                    )
                  : currentQ.original.incorrectSentence}
              </p>
            </div>

            <div className="mt-5 grid gap-3">
              {currentQ.options.map((opt, idx) => {
                const isPicked = pickedIndex === idx;
                const isCorrectOpt = idx === currentQ.correctIndex;
                let style =
                  'border-[#2A3A58] bg-[#0B1220] text-[#F5F1E8] hover:border-[#D4A843] hover:bg-[#18233A]';
                if (pickedIndex !== null) {
                  if (isCorrectOpt) style = 'border-[#10B981] bg-[#10B981]/15 text-[#F5F1E8]';
                  else if (isPicked) style = 'border-[#E05252] bg-[#E05252]/15 text-[#F5F1E8]';
                  else style = 'border-[#2A3A58]/50 bg-[#0B1220]/50 text-[#A8B3C7]';
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={pickedIndex !== null}
                    onClick={() => handleSelect(idx)}
                    className={`flex min-h-[56px] items-center gap-3 rounded-md border px-4 py-3 text-left text-base font-medium transition-colors disabled:cursor-default ${style}`}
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

            {/* Highlighted correction + explanation */}
            {pickedIndex !== null && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 rounded-md border border-[#10B981]/50 bg-[#10B981]/10 p-4"
              >
                <div className="text-xs font-semibold text-[#10B981]">सुधरा हुआ शुद्ध वाक्य</div>
                <p className="mt-1 font-display text-lg font-bold text-[#F5F1E8]">
                  {renderHighlightedSentence(
                    correctSentence,
                    currentQ.original.correctedSegment,
                    'bg-[#10B981]/25 text-[#6EE7B7]',
                  )}
                </p>
                <p className="mt-2 text-sm text-[#F5F1E8]">
                  {currentQ.original.explanation}
                </p>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#D4A843] px-5 py-2 text-sm font-bold text-[#0B1220] hover:bg-[#E5BC5E]"
                  >
                    <span>
                      {currentIndex + 1 >= prepared.length ? 'परिणाम देखें' : 'अगला वाक्य'}
                    </span>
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

