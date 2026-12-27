import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Award,
  CheckCircle2,
  Home,
  RotateCcw,
  ShieldCheck,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { MatchResult } from '../types/game';
import { MODE_LABELS, TOPIC_MAP } from '../data/topics';
import { ACHIEVEMENT_MAP } from '../data/achievements';
import { formatDuration } from '../lib/scoring';

interface ResultsScreenProps {
  result: MatchResult;
  onPlayAgain: () => void;
  onReturnHome: () => void;
  onViewLeaderboard: () => void;
}

export function ResultsScreen({
  result,
  onPlayAgain,
  onReturnHome,
  onViewLeaderboard,
}: ResultsScreenProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const [showAllAnswers, setShowAllAnswers] = useState(false);

  const wrongAnswers = result.answers.filter((a) => !a.isCorrect);
  const displayedAnswers = showAllAnswers ? result.answers : wrongAnswers;

  // Animated score counter
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || result.score === 0) {
      setDisplayScore(result.score);
      return;
    }

    const duration = 650;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * result.score));
      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
      }
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [result.score]);

  // Subtle celebratory confetti on major milestones
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const celebrate =
      result.isNewPersonalBest ||
      result.accuracy === 100 ||
      result.unlockedAchievements.length > 0;
    if (celebrate && result.score > 0) {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.65 },
        colors: ['#D4A843', '#E5BC5E', '#10B981', '#F5F1E8'],
      });
    }
  }, [result.accuracy, result.isNewPersonalBest, result.score, result.unlockedAchievements.length]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-lg border border-[#2A3A58] bg-[#121B2E] p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2A3A58] pb-6">
          <div>
            <p className="text-sm font-medium text-[#D4A843]">
              {MODE_LABELS[result.mode]} · परिणाम सारांश
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#F5F1E8] sm:text-4xl">
              {result.accuracy >= 90
                ? 'उत्कृष्ट प्रदर्शन!'
                : result.accuracy >= 70
                  ? 'बहुत बढ़िया प्रयास!'
                  : 'अच्छा अभ्यास!'}
            </h1>
            {result.isServerValidated && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#10B981]">
                <ShieldCheck className="h-4 w-4" />
                <span>सर्वर द्वारा सत्यापित स्कोर</span>
              </p>
            )}
          </div>

          <div className="text-left sm:text-right">
            <div className="text-xs text-[#A8B3C7]">अंतिम स्कोर</div>
            <div className="font-mono text-4xl font-bold text-[#D4A843] tabular-nums sm:text-5xl">
              {displayScore}
            </div>
            {result.isNewPersonalBest && result.score > 0 && (
              <div className="mt-1 text-xs font-semibold text-[#10B981]">
                नया व्यक्तिगत सर्वश्रेष्ठ! (पूर्व: {result.previousPersonalBest})
              </div>
            )}
          </div>
        </div>

        {/* Key metrics grid */}
        <dl className="mt-6 grid grid-cols-2 gap-4 border-b border-[#2A3A58] pb-6 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="text-xs text-[#A8B3C7]">सटीकता</dt>
            <dd className="mt-1 font-mono text-xl font-semibold text-[#F5F1E8] tabular-nums">
              {result.accuracy}%
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A8B3C7]">सही उत्तर</dt>
            <dd className="mt-1 font-mono text-xl font-semibold text-[#10B981] tabular-nums">
              {result.correctCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A8B3C7]">गलत उत्तर</dt>
            <dd className="mt-1 font-mono text-xl font-semibold text-[#E05252] tabular-nums">
              {result.incorrectCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A8B3C7]">सर्वोच्च श्रृंखला</dt>
            <dd className="mt-1 font-mono text-xl font-semibold text-[#D4A843] tabular-nums">
              {result.highestStreak}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A8B3C7]">कुल समय</dt>
            <dd className="mt-1 font-mono text-lg font-semibold text-[#F5F1E8] tabular-nums">
              {formatDuration(result.timeTakenMs)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A8B3C7]">लीडरबोर्ड रैंक</dt>
            <dd className="mt-1 font-mono text-xl font-semibold text-[#F5F1E8] tabular-nums">
              {result.leaderboardRank !== null ? `#${result.leaderboardRank}` : '—'}
            </dd>
          </div>
        </dl>

        {/* Leaderboard status notice (honest messaging) */}
        {result.leaderboardStatusMessage && (
          <p className="mt-4 text-xs text-[#A8B3C7]">{result.leaderboardStatusMessage}</p>
        )}

        {/* Newly unlocked achievements */}
        {result.unlockedAchievements.length > 0 && (
          <div className="mt-6 rounded-md border border-[#D4A843]/50 bg-[#D4A843]/10 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#D4A843]">
              <Award className="h-5 w-5" />
              <span>नई उपलब्धि अर्जित की!</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#F5F1E8]">
              {result.unlockedAchievements.map((id) => (
                <span key={id} className="font-semibold">
                  {ACHIEVEMENT_MAP[id]?.title ?? id}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-md bg-[#D4A843] px-6 py-2.5 text-base font-bold text-[#0B1220] hover:bg-[#E5BC5E]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>फिर से खेलें</span>
          </button>

          {(result.mode === 'mahayuddh' || result.mode === 'timeChallenge') && (
            <button
              type="button"
              onClick={onViewLeaderboard}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-md border border-[#2A3A58] bg-[#0B1220] px-5 py-2.5 text-sm font-semibold text-[#F5F1E8] hover:border-[#D4A843]/70"
            >
              <Trophy className="h-4 w-4 text-[#D4A843]" />
              <span>लीडरबोर्ड देखें</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-md border border-[#2A3A58] bg-transparent px-5 py-2.5 text-sm font-semibold text-[#A8B3C7] hover:text-[#F5F1E8]"
          >
            <Home className="h-4 w-4" />
            <span>मुख्य पृष्ठ</span>
          </button>
        </div>
      </motion.div>

      {/* Topic-wise breakdown */}
      {result.topicBreakdown.length > 0 && (
        <section className="mt-6 rounded-lg border border-[#2A3A58] bg-[#121B2E] p-6">
          <h2 className="font-display text-xl font-bold text-[#F5F1E8]">
            विषयवार प्रदर्शन
          </h2>
          <div className="mt-4 space-y-4">
            {result.topicBreakdown.map((item) => (
              <div key={item.topic}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#F5F1E8]">{item.name}</span>
                  <span className="font-mono text-xs text-[#A8B3C7] tabular-nums">
                    {item.correct}/{item.total} ({item.accuracy}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0B1220]">
                  <div
                    className={`h-full origin-left transition-transform duration-500 ${
                      item.accuracy >= 80
                        ? 'bg-[#10B981]'
                        : item.accuracy >= 50
                          ? 'bg-[#D4A843]'
                          : 'bg-[#E05252]'
                    }`}
                    style={{ transform: `scaleX(${item.accuracy / 100})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Wrong answers review */}
      {result.answers.length > 0 && (
        <section className="mt-6 rounded-lg border border-[#2A3A58] bg-[#121B2E] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-[#F5F1E8]">
              {showAllAnswers
                ? `सभी प्रश्नों की समीक्षा (${result.answers.length})`
                : `गलत उत्तरों की समीक्षा (${wrongAnswers.length})`}
            </h2>
            {wrongAnswers.length !== result.answers.length && (
              <button
                type="button"
                onClick={() => setShowAllAnswers((prev) => !prev)}
                className="text-sm font-medium text-[#D4A843] hover:text-[#E5BC5E]"
              >
                {showAllAnswers ? 'केवल गलत उत्तर दिखाएँ' : 'सभी प्रश्न दिखाएँ'}
              </button>
            )}
          </div>

          {displayedAnswers.length === 0 ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-[#10B981]">
              <CheckCircle2 className="h-5 w-5" />
              <span>शानदार! इस दौर में आपका एक भी उत्तर गलत नहीं हुआ।</span>
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#2A3A58]">
              {displayedAnswers.map((ans, idx) => (
                <div key={`${ans.questionId}-${idx}`} className="py-4 first:pt-2 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-base font-semibold text-[#F5F1E8]">
                      {ans.prompt}
                    </p>
                    <span className="shrink-0 text-xs text-[#A8B3C7]">
                      {TOPIC_MAP[ans.topic]?.name}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        ans.isCorrect ? 'text-[#10B981]' : 'text-[#E05252]'
                      }`}
                    >
                      {ans.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>आपका उत्तर: {ans.selectedOption}</span>
                    </span>
                    {!ans.isCorrect && (
                      <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>सही उत्तर: {ans.correctOption}</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-[#A8B3C7]">{ans.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
