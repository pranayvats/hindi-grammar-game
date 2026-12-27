import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { AnswerRecord, MatchingCategory, MatchingPair } from '../types/game';
import { MATCHING_CATEGORY_LABELS, MATCHING_PAIRS } from '../data/matchingPairs';
import { shuffleRandom } from '../lib/scoring';
import { gameAudio } from '../lib/audio';

interface WordMatchingModeProps {
  enabledCategories: MatchingCategory[];
  onComplete: (answers: AnswerRecord[], durationMs: number, score: number) => void;
  onExitHome: () => void;
}

type CategoryFilter = MatchingCategory | 'all';

const ROUND_SIZE = 6;

export function WordMatchingMode({ enabledCategories, onComplete, onExitHome }: WordMatchingModeProps) {
  const [availableCategories] = useState(() => enabledCategories);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [roundKey, setRoundKey] = useState(0);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [draggingLeftId, setDraggingLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [wrongFlash, setWrongFlash] = useState<{ leftId: string; rightId: string } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [lastExplanation, setLastExplanation] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number>(Date.now());
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const flashTimer = useRef<number | null>(null);
  useEffect(() => () => { if (flashTimer.current !== null) clearTimeout(flashTimer.current); }, []);

  const roundPairs = useMemo<MatchingPair[]>(() => {
    const source =
      category === 'all'
        ? MATCHING_PAIRS.filter(p => availableCategories.includes(p.category))
        : MATCHING_PAIRS.filter((p) => p.category === category && availableCategories.includes(p.category));
    return shuffleRandom(source).slice(0, ROUND_SIZE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, roundKey, availableCategories]);

  const rightColumn = useMemo<MatchingPair[]>(() => {
    return shuffleRandom(roundPairs);
  }, [roundPairs]);

  const resetRound = useCallback((nextCategory?: CategoryFilter) => {
    if (flashTimer.current !== null) clearTimeout(flashTimer.current);
    gameAudio.click();
    if (nextCategory) setCategory(nextCategory);
    setRoundKey((k) => k + 1);
    setSelectedLeftId(null);
    setDraggingLeftId(null);
    setMatchedIds(new Set());
    setWrongFlash(null);
    setMistakes(0);
    setLastExplanation(null);
    setRecords([]);
    setStartedAt(Date.now());
  }, []);

  const attemptMatch = useCallback(
    (leftId: string, rightId: string) => {
      if (matchedIds.has(leftId) || matchedIds.has(rightId) || matchedIds.size === roundPairs.length) return;
      const leftPair = roundPairs.find((p) => p.id === leftId);
      if (!leftPair) return;

      if (leftId === rightId) {
        gameAudio.correct();
        const nextMatched = new Set(matchedIds);
        nextMatched.add(leftId);
        setMatchedIds(nextMatched);
        setSelectedLeftId(null);
        setDraggingLeftId(null);
        setLastExplanation(`${leftPair.left} ↔ ${leftPair.right}: ${leftPair.explanation}`);

        const topicId =
          leftPair.category === 'paryayvachi'
            ? 'paryayvachi'
            : leftPair.category === 'vilom'
              ? 'vilom'
              : 'muhavare';

        const prevStreak = records.at(-1)?.streakAtAnswer ?? 0;
        const nextRecords: AnswerRecord[] = [
          ...records,
          {
            questionId: leftPair.id,
            topic: topicId,
            difficulty: 'medium',
            prompt: `${leftPair.left} का सही मिलान`,
            selectedOption: leftPair.right,
            correctOption: leftPair.right,
            isCorrect: true,
            pointsEarned: 150,
            streakAtAnswer: prevStreak + 1,
            multiplierAtAnswer: 1,
            explanation: leftPair.explanation,
          },
        ];
        setRecords(nextRecords);

      } else {
        const rightPair = roundPairs.find(p => p.id === rightId);
        if (!rightPair) return;
        gameAudio.incorrect();
        setMistakes((m) => m + 1);
        setWrongFlash({ leftId, rightId });
        setSelectedLeftId(null);
        setDraggingLeftId(null);
        setRecords(prev => [...prev, {
          questionId: leftPair.id, topic: leftPair.category, difficulty: 'medium',
          prompt: `${leftPair.left} का सही मिलान`, selectedOption: rightPair.right,
          correctOption: leftPair.right, isCorrect: false, pointsEarned: 0,
          streakAtAnswer: 0, multiplierAtAnswer: 1, explanation: leftPair.explanation,
        }]);
        if (flashTimer.current !== null) clearTimeout(flashTimer.current);
        flashTimer.current = window.setTimeout(() => setWrongFlash(null), 450);
      }
    },
    [matchedIds, mistakes, onComplete, records, roundPairs, startedAt],
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2A3A58] pb-5">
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
            शब्द मिलान
          </h1>
          <p className="mt-1 text-sm text-[#A8B3C7]">
            बाईं ओर से शब्द चुनें (या खींचकर ले जाएँ) और दाईं ओर सही जोड़ी से मिलाएँ।
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm tabular-nums text-[#A8B3C7]">
          <span>
            मिलाए गए: <strong className="text-[#10B981]">{matchedIds.size}/{roundPairs.length}</strong>
          </span>
          <span>
            त्रुटियाँ: <strong className="text-[#E05252]">{mistakes}</strong>
          </span>
          <button
            type="button"
            onClick={() => resetRound()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#2A3A58] bg-[#121B2E] px-3 text-xs font-semibold text-[#F5F1E8] hover:border-[#D4A843]/70"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>नया दौर</span>
          </button>
        </div>
      </div>

      {/* Category segmented filter */}
      <div className="mt-5 flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: 'सभी मिश्रित' },
            { id: 'paryayvachi', label: MATCHING_CATEGORY_LABELS.paryayvachi },
            { id: 'vilom', label: MATCHING_CATEGORY_LABELS.vilom },
            { id: 'muhavare', label: MATCHING_CATEGORY_LABELS.muhavare },
          ] as Array<{ id: CategoryFilter; label: string }>
        ).filter(tab => tab.id === 'all' || availableCategories.includes(tab.id)).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => resetRound(tab.id)}
            className={`min-h-[40px] whitespace-nowrap rounded-md border px-4 py-1.5 text-sm font-semibold transition-colors ${
              category === tab.id
                ? 'border-[#D4A843] bg-[#D4A843] text-[#0B1220]'
                : 'border-[#2A3A58] bg-[#121B2E] text-[#A8B3C7] hover:text-[#F5F1E8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Two-column interactive matching board */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6">
        <div className="space-y-3">
          <h2 className="text-xs font-semibold text-[#D4A843]">शब्द / मुहावरा</h2>
          {roundPairs.map((pair) => {
            const isMatched = matchedIds.has(pair.id);
            const isSelected = selectedLeftId === pair.id;
            const isWrong = wrongFlash?.leftId === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                draggable={!isMatched}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', pair.id);
                  e.dataTransfer.effectAllowed = 'move';
                  setDraggingLeftId(pair.id);
                  setSelectedLeftId(pair.id);
                }}
                onDragEnd={() => setDraggingLeftId(null)}
                disabled={isMatched}
                onClick={() => {
                  gameAudio.click();
                  setSelectedLeftId(isSelected ? null : pair.id);
                }}
                className={`flex min-h-[58px] w-full items-center justify-between gap-2 rounded-md border px-4 py-3 text-left text-base font-semibold transition-colors ${
                  isMatched
                    ? 'border-[#10B981]/60 bg-[#10B981]/12 text-[#10B981]'
                    : isWrong
                      ? 'border-[#E05252] bg-[#E05252]/15 text-[#F5F1E8]'
                      : isSelected
                        ? 'border-[#D4A843] bg-[#D4A843]/15 text-[#F5F1E8]'
                        : 'cursor-grab border-[#2A3A58] bg-[#121B2E] text-[#F5F1E8] hover:border-[#D4A843]/70 active:cursor-grabbing'
                }`}
              >
                <span className="min-w-0 break-words">{pair.left}<small className="block text-xs font-normal text-[#A8B3C7]">{MATCHING_CATEGORY_LABELS[pair.category]}</small></span>
                {isMatched && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />}
                {isWrong && <XCircle className="h-5 w-5 shrink-0 text-[#E05252]" />}
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-semibold text-[#D4A843]">समानार्थी / विलोम / अर्थ</h2>
          {rightColumn.map((pair) => {
            const isMatched = matchedIds.has(pair.id);
            const isWrong = wrongFlash?.rightId === pair.id;
            const activeSource = draggingLeftId || selectedLeftId;
            return (
              <motion.button
                key={`r-${pair.id}`}
                type="button"
                disabled={isMatched}
                onDragOver={(e) => {
                  if (!isMatched) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const source = e.dataTransfer.getData('text/plain') || activeSource;
                  if (source) attemptMatch(source, pair.id);
                }}
                onClick={() => {
                  if (activeSource) attemptMatch(activeSource, pair.id);
                }}
                whileTap={!isMatched && activeSource ? { scale: 0.98 } : undefined}
                className={`flex min-h-[58px] w-full items-center justify-between gap-2 rounded-md border px-4 py-3 text-left text-base font-medium transition-colors ${
                  isMatched
                    ? 'border-[#10B981]/60 bg-[#10B981]/12 text-[#10B981]'
                    : isWrong
                      ? 'border-[#E05252] bg-[#E05252]/15 text-[#F5F1E8]'
                      : activeSource
                        ? 'border-[#2A3A58] bg-[#121B2E] text-[#F5F1E8] hover:border-[#D4A843] hover:bg-[#18233A]'
                        : 'border-[#2A3A58] bg-[#121B2E] text-[#F5F1E8]'
                }`}
              >
                <span className="min-w-0 break-words">{pair.right}</span>
                {isMatched && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />}
                {isWrong && <XCircle className="h-5 w-5 shrink-0 text-[#E05252]" />}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Contextual explanation bar */}
      {lastExplanation && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 rounded-md border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-3 text-sm text-[#F5F1E8]"
        >
          <strong className="text-[#10B981]">सही मिलान! </strong>
          {lastExplanation}
        </motion.div>
      )}
      {roundPairs.length > 0 && matchedIds.size === roundPairs.length && (
        <button type="button" className="mt-5 min-h-12 rounded-lg bg-[#D4A843] px-6 font-bold text-[#0B1220]"
          onClick={() => onComplete(records, Date.now() - startedAt, Math.max(0, roundPairs.length * 150 - mistakes * 25))}>
          परिणाम देखें
        </button>
      )}
    </div>
  );
}

