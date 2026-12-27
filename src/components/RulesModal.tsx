import { useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, ArrowRight, Keyboard, X } from 'lucide-react';
import type { CompetitiveMode } from '../types/game';
import { MODE_LABELS } from '../data/topics';
import { sanitizeNickname } from '../lib/scoring';

interface RulesModalProps {
  mode: CompetitiveMode;
  initialNickname: string;
  onCancel: () => void;
  onConfirm: (nickname: string) => void;
  isLoading?: boolean;
}

export function RulesModal({
  mode,
  initialNickname,
  onCancel,
  onConfirm,
  isLoading = false,
}: RulesModalProps) {
  const [nickname, setNickname] = useState(initialNickname);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    const check = sanitizeNickname(nickname);
    if (!check.valid) {
      setError(check.error || 'कृपया मान्य उपनाम दर्ज करें।');
      return;
    }
    setError(null);
    onConfirm(check.nickname);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B1220]/85 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.2 }}
        className="max-h-[95dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#2A3A58] bg-[#121B2E] p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#2A3A58] pb-4">
          <div>
            <p className="text-xs font-medium text-[#D4A843]">प्रतिस्पर्धात्मक नियम</p>
            <h2
              id="rules-modal-title"
              className="mt-1 font-display text-2xl font-bold text-[#F5F1E8]"
            >
              {MODE_LABELS[mode]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#2A3A58] text-[#A8B3C7] hover:border-[#D4A843]/60 hover:text-[#F5F1E8]"
            aria-label="बंद करें"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <p className="text-sm text-[#A8B3C7]">
            {mode === 'mahayuddh'
              ? 'सभी विषय सक्रिय होने पर 15 प्रश्न होंगे — 5 सरल, 5 मध्यम और 5 कठिन। चुने हुए विषयों के साथ स्थानीय मुकाबला भी खेल सकते हैं।'
              : 'आपको 60 सेकंड मिलेंगे। बिना रुके अधिक से अधिक सही उत्तर दें और लगातार सही श्रृंखला बनाकर गुणक अंक अर्जित करें।'}
          </p>

          <div className="grid grid-cols-3 gap-3 border-y border-[#2A3A58] py-4 text-center">
            <div>
              <div className="text-xs text-[#A8B3C7]">सरल</div>
              <div className="mt-0.5 font-mono text-lg font-semibold text-[#F5F1E8] tabular-nums">100</div>
            </div>
            <div>
              <div className="text-xs text-[#A8B3C7]">मध्यम</div>
              <div className="mt-0.5 font-mono text-lg font-semibold text-[#F5F1E8] tabular-nums">150</div>
            </div>
            <div>
              <div className="text-xs text-[#A8B3C7]">कठिन</div>
              <div className="mt-0.5 font-mono text-lg font-semibold text-[#F5F1E8] tabular-nums">200</div>
            </div>
          </div>

          <div className="text-sm text-[#A8B3C7]">
            <p className="font-semibold text-[#F5F1E8]">लगातार सही उत्तर गुणक:</p>
            <p className="mt-1 tabular-nums">
              3 सही → <span className="font-mono text-[#D4A843]">1.25×</span>
              <span aria-hidden="true"> · </span>
              5 सही → <span className="font-mono text-[#D4A843]">1.5×</span>
              <span aria-hidden="true"> · </span>
              10 सही → <span className="font-mono text-[#D4A843]">2×</span>
            </p>
            <p className="mt-1 text-xs">गलत उत्तर देने पर लगातार श्रृंखला शून्य हो जाती है।</p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#A8B3C7]">
            <Keyboard className="h-4 w-4 text-[#D4A843] shrink-0" />
            <span>कीबोर्ड नियंत्रण: विकल्प चुनने के लिए 1–4 कुंजी दबाएँ।</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="player-nickname-input"
              className="block text-sm font-medium text-[#F5F1E8]"
            >
              खिलाड़ी का उपनाम (Nickname)
            </label>
            <input
              id="player-nickname-input"
              type="text"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                if (error) setError(null);
              }}
              placeholder="उदाहरण: शब्दवीर"
              maxLength={20}
              autoFocus
              className="mt-1.5 w-full rounded-md border border-[#2A3A58] bg-[#0B1220] px-3.5 py-2.5 text-base text-[#F5F1E8] placeholder:text-[#A8B3C7]/50 focus:border-[#D4A843]"
            />
            <p className="mt-1 text-xs text-[#A8B3C7]">
              केवल काल्पनिक उपनाम लिखें। यह ऑनलाइन रैंकिंग में सार्वजनिक होगा। अपना नाम, फ़ोन या ईमेल न लिखें।
            </p>
            {error && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-[#E05252]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] rounded-md border border-[#2A3A58] px-4 py-2 text-sm font-medium text-[#A8B3C7] hover:text-[#F5F1E8]"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#D4A843] px-5 py-2 text-sm font-bold text-[#0B1220] hover:bg-[#E5BC5E] disabled:opacity-60"
            >
              <span>{isLoading ? 'सत्र तैयार हो रहा है...' : 'मुकाबला शुरू करें'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

