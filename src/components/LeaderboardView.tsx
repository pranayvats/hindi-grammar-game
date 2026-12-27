import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Crown, RefreshCw, Trophy } from 'lucide-react';
import type { CompetitiveMode, LeaderboardResponse, PlayerProgress } from '../types/game';
import { MODE_LABELS } from '../data/topics';
import { fetchLeaderboard } from '../lib/api';
import { formatDuration } from '../lib/scoring';

interface LeaderboardViewProps {
  progress: PlayerProgress;
  initialMode?: CompetitiveMode;
}

export function LeaderboardView({
  progress,
  initialMode = 'mahayuddh',
}: LeaderboardViewProps) {
  const [mode, setMode] = useState<CompetitiveMode>(initialMode);
  const [range, setRange] = useState<'today' | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<LeaderboardResponse | null>(null);

  const requestId = useRef(0);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    const res = await fetchLeaderboard(mode, range);
    if (id !== requestId.current) return;
    setData(res);
    setLoading(false);
  }, [mode, range]);

  useEffect(() => {
    void load();
    return () => { requestId.current++; };
  }, [load]);

  const podium = data?.available ? data.entries.slice(0, 3) : [];
  const personalBest = progress.personalBests[mode];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2A3A58] pb-5">
        <div>
          <p className="text-xs font-medium text-[#D4A843]">वैश्विक रैंकिंग · शीर्ष 50</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F5F1E8]">
            लीडरबोर्ड
          </h1>
          <p className="mt-1 text-sm text-[#A8B3C7]">
            केवल सर्वर द्वारा सत्यापित प्रतिस्पर्धात्मक स्कोर प्रदर्शित किए जाते हैं।
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-[#A8B3C7]">इस डिवाइस पर सर्वश्रेष्ठ ({MODE_LABELS[mode]})</div>
            <div className="font-mono text-xl font-bold text-[#D4A843] tabular-nums">
              {personalBest}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#2A3A58] bg-[#121B2E] px-3.5 text-sm font-medium text-[#F5F1E8] hover:border-[#D4A843]/70 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>ताज़ा करें</span>
          </button>
        </div>
      </div>

      {/* Mode & Time Range controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-[#2A3A58] bg-[#121B2E] p-1">
          {(['mahayuddh', 'timeChallenge'] as CompetitiveMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`min-h-[38px] whitespace-nowrap rounded px-4 text-sm font-semibold transition-colors ${
                mode === m
                  ? 'bg-[#D4A843] text-[#0B1220]'
                  : 'text-[#A8B3C7] hover:text-[#F5F1E8]'
              }`}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-md border border-[#2A3A58] bg-[#121B2E] p-1">
          <button
            type="button"
            onClick={() => setRange('today')}
            className={`min-h-[38px] whitespace-nowrap rounded px-4 text-sm font-semibold transition-colors ${
              range === 'today'
                ? 'bg-[#18233A] text-[#D4A843]'
                : 'text-[#A8B3C7] hover:text-[#F5F1E8]'
            }`}
          >
            आज की रैंकिंग
          </button>
          <button
            type="button"
            onClick={() => setRange('all')}
            className={`min-h-[38px] whitespace-nowrap rounded px-4 text-sm font-semibold transition-colors ${
              range === 'all'
                ? 'bg-[#18233A] text-[#D4A843]'
                : 'text-[#A8B3C7] hover:text-[#F5F1E8]'
            }`}
          >
            सर्वकालिक
          </button>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="mt-8 rounded-lg border border-[#2A3A58] bg-[#121B2E] p-10 text-center text-sm text-[#A8B3C7]">
          रैंकिंग लोड हो रही है...
        </div>
      )}

      {/* Unavailable / Not configured state (honest, zero fake players) */}
      {!loading && data && !data.available && (
        <div className="mt-8 rounded-lg border border-[#2A3A58] bg-[#121B2E] p-8 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-[#D4A843]" />
          <h2 className="mt-3 font-display text-xl font-bold text-[#F5F1E8]">
            ऑनलाइन लीडरबोर्ड अभी अनुपलब्ध है
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#A8B3C7]">
            {data.reason ||
              'Supabase डेटाबेस अभी कनेक्ट नहीं है। कृपया स्थानीय अभ्यास जारी रखें — कोई भी नकली खिलाड़ी नहीं दिखाया जाता।'}
          </p>
        </div>
      )}

      {/* Empty state */}
      {!loading && data && data.available && data.entries.length === 0 && (
        <div className="mt-8 rounded-lg border border-[#2A3A58] bg-[#121B2E] p-10 text-center">
          <Trophy className="mx-auto h-8 w-8 text-[#D4A843]" />
          <h2 className="mt-3 font-display text-xl font-bold text-[#F5F1E8]">
            अभी कोई रैंकिंग दर्ज नहीं है
          </h2>
          <p className="mt-1 text-sm text-[#A8B3C7]">
            {MODE_LABELS[mode]} खेलकर शीर्ष स्थान पर आने वाले पहले खिलाड़ी बनें।
          </p>
        </div>
      )}

      {/* Top 3 podium */}
      {!loading && data?.available && podium.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {podium.map((entry, idx) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`rounded-lg border p-5 ${
                idx === 0
                  ? 'border-[#D4A843] bg-[#18233A]'
                  : 'border-[#2A3A58] bg-[#121B2E]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-[#D4A843] tabular-nums">
                  #{entry.rank}
                </span>
                <Crown
                  className={`h-5 w-5 ${
                    idx === 0
                      ? 'text-[#D4A843]'
                      : idx === 1
                        ? 'text-[#CBD5E1]'
                        : 'text-[#B45309]'
                  }`}
                />
              </div>
              <div className="mt-3 truncate font-display text-xl font-bold text-[#F5F1E8]">
                {entry.nickname}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#D4A843] tabular-nums">
                {entry.score}
              </div>
              <div className="mt-2 text-xs text-[#A8B3C7] tabular-nums">
                सटीकता {entry.accuracy}% · {entry.correct_count}/{entry.total_count} सही
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Top 50 rankings table */}
      {!loading && data?.available && data.entries.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-lg border border-[#2A3A58] bg-[#121B2E]">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#2A3A58] text-xs font-medium text-[#A8B3C7]">
                <th className="px-4 py-3">रैंक</th>
                <th className="px-4 py-3">उपनाम</th>
                <th className="px-4 py-3">स्कोर</th>
                <th className="px-4 py-3">सही</th>
                <th className="px-4 py-3">सटीकता</th>
                <th className="px-4 py-3">समय</th>
                <th className="px-4 py-3">तिथि</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A3A58]">
              {data.entries.map((row) => {
                const isMe =
                  progress.nickname &&
                  row.nickname.toLowerCase() === progress.nickname.toLowerCase();
                return (
                  <tr
                    key={row.id}
                    className={isMe ? 'bg-[#D4A843]/10' : 'hover:bg-[#18233A]/60'}
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-[#D4A843] tabular-nums">
                      #{row.rank}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#F5F1E8]">
                      {row.nickname}
                      {isMe && <span className="ml-2 text-xs text-[#D4A843]">(आप)</span>}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[#F5F1E8] tabular-nums">
                      {row.score}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#A8B3C7] tabular-nums">
                      {row.correct_count}/{row.total_count}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#A8B3C7] tabular-nums">
                      {row.accuracy}%
                    </td>
                    <td className="px-4 py-3 font-mono text-[#A8B3C7] tabular-nums">
                      {formatDuration(row.time_taken_ms)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#A8B3C7] tabular-nums">
                      {new Date(row.created_at).toLocaleDateString('hi-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

