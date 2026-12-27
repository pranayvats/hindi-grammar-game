import { Volume2, VolumeX, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { PlayerProgress, TopicId } from '../types/game';
import { TOPICS } from '../data/topics';

interface SettingsDrawerProps {
  progress: PlayerProgress;
  onClose: () => void;
  onUpdateSound: (enabled: boolean, volume: number) => void;
  onToggleTopic: (topicId: TopicId) => void;
  onResetAllTopics: () => void;
}

export function SettingsDrawer({
  progress,
  onClose,
  onUpdateSound,
  onToggleTopic,
  onResetAllTopics,
}: SettingsDrawerProps) {
  const enabledCount = Object.values(progress.enabledTopics).filter(Boolean).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1220]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex h-full w-full max-w-md flex-col border-l border-[#2A3A58] bg-[#121B2E]"
      >
        <div className="flex items-center justify-between border-b border-[#2A3A58] px-6 py-4">
          <h2 id="settings-title" className="font-display text-xl font-bold text-[#F5F1E8]">
            सेटिंग्स एवं पाठ्यक्रम
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2A3A58] text-[#A8B3C7] hover:text-[#F5F1E8]"
            aria-label="सेटिंग्स बंद करें"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-8">
          {/* Audio section */}
          <section>
            <h3 className="font-display text-base font-semibold text-[#F5F1E8]">ध्वनि प्रभाव</h3>
            <div className="mt-3 rounded-lg border border-[#2A3A58] bg-[#0B1220] p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-[#F5F1E8]">
                  {progress.soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#D4A843]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#A8B3C7]" />
                  )}
                  <span>गेम साउंड</span>
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateSound(!progress.soundEnabled, progress.soundVolume)}
                  className={`min-h-[36px] rounded-md px-3 text-sm font-semibold transition-colors ${
                    progress.soundEnabled
                      ? 'bg-[#D4A843] text-[#0B1220]'
                      : 'border border-[#2A3A58] bg-[#121B2E] text-[#A8B3C7]'
                  }`}
                >
                  {progress.soundEnabled ? 'चालू' : 'बंद'}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-[#A8B3C7]">
                  <label htmlFor="sound-volume-slider">ध्वनि स्तर (Volume)</label>
                  <span className="font-mono tabular-nums text-[#F5F1E8]">
                    {Math.round(progress.soundVolume * 100)}%
                  </span>
                </div>
                <input
                  id="sound-volume-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={progress.soundVolume}
                  disabled={!progress.soundEnabled}
                  onChange={(e) => onUpdateSound(progress.soundEnabled, Number(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#2A3A58] accent-[#D4A843] disabled:opacity-40"
                />
              </div>
            </div>
          </section>

          {/* Editable syllabus topic toggles */}
          <section>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-[#F5F1E8]">
                  पाठ्यक्रम विषय ({enabledCount}/{TOPICS.length})
                </h3>
                <p className="mt-0.5 text-xs text-[#A8B3C7]">
                  विद्यालय के पाठ्यक्रम से बाहर के विषयों को बंद किया जा सकता है।
                </p>
              </div>
              <button
                type="button"
                onClick={onResetAllTopics}
                className="text-xs font-medium text-[#D4A843] hover:text-[#E5BC5E]"
              >
                सभी चालू करें
              </button>
            </div>

            <div className="mt-3 divide-y divide-[#2A3A58] rounded-lg border border-[#2A3A58] bg-[#0B1220]">
              {TOPICS.map((topic) => {
                const enabled = progress.enabledTopics[topic.id];
                const isLastEnabled = enabled && enabledCount === 1;
                return (
                  <label
                    key={topic.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 ${
                      isLastEnabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:bg-[#121B2E]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F5F1E8]">{topic.name}</div>
                      <div className="truncate text-xs text-[#A8B3C7]">{topic.description}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enabled}
                      disabled={isLastEnabled}
                      onChange={() => onToggleTopic(topic.id)}
                      className="h-5 w-5 shrink-0 accent-[#D4A843]"
                    />
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        <div className="border-t border-[#2A3A58] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full rounded-md bg-[#D4A843] px-4 py-2 text-sm font-bold text-[#0B1220] hover:bg-[#E5BC5E]"
          >
            सहेजें और वापस जाएँ
          </button>
        </div>
      </motion.aside>
    </div>
  );
}
