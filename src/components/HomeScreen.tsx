import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  FileCheck2,
  GitCompareArrows,
  Swords,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameMode, PlayerProgress, ScreenRoute } from '../types/game';
import { getEnabledTopicCount } from '../lib/storage';
import { ALL_QUESTIONS } from '../data/questions';

interface HomeScreenProps {
  progress: PlayerProgress;
  onSelectMode: (mode: GameMode) => void;
  onNavigate: (route: ScreenRoute) => void;
  onToggleSound: () => void;
}

const ARENA_BG_URL = '/src/assets/images/vyakaran_arena_pattern_1798375727155.jpg';

const MODES: Array<{
  mode: GameMode;
  num: string;
  title: string;
  meta: string;
  summary: string;
  icon: typeof Swords;
  featured?: boolean;
}> = [
  {
    mode: 'mahayuddh',
    num: '01',
    title: 'महायुद्ध',
    meta: '15 प्रश्न · बढ़ता क्रम · लीडरबोर्ड',
    summary: '5 सरल, 5 मध्यम और 5 कठिन प्रश्न। लगातार सही उत्तरों पर गुणक अंक पाएँ।',
    icon: Swords,
    featured: true,
  },
  {
    mode: 'timeChallenge',
    num: '02',
    title: 'समय चुनौती',
    meta: '60 सेकंड · निरंतर प्रश्न · लीडरबोर्ड',
    summary: 'तेज़ गति और सटीकता की परीक्षा। एक मिनट में अधिकतम सही उत्तर दें।',
    icon: Timer,
  },
  {
    mode: 'practice',
    num: '03',
    title: 'अभ्यास',
    meta: 'विषयवार · असीमित समय · व्याख्या सहित',
    summary: 'किसी भी व्याकरण विषय का चयन करें और तुरंत व्याख्या के साथ सीखें।',
    icon: BookOpen,
  },
  {
    mode: 'wordMatching',
    num: '04',
    title: 'शब्द मिलान',
    meta: 'पर्यायवाची · विलोम · मुहावरे',
    summary: 'ड्रैग-एंड-ड्रॉप या टैप करके सही जोड़े मिलाएँ। टच स्क्रीन अनुकूल।',
    icon: GitCompareArrows,
  },
  {
    mode: 'sentenceFix',
    num: '05',
    title: 'वाक्य सुधार',
    meta: '12 वाक्य · त्रुटि पहचान · नियम व्याख्या',
    summary: 'अशुद्ध वाक्य का शुद्ध रूप चुनें और सुधरे हुए अंश को स्पष्ट रूप से समझें।',
    icon: FileCheck2,
  },
];

export function HomeScreen({
  progress,
  onSelectMode,
  onNavigate,
  onToggleSound,
}: HomeScreenProps) {
  const enabledCount = getEnabledTopicCount(progress.enabledTopics);

  return (
    <div className="relative overflow-x-clip">
      {/* Subtle geometric mandala background hero section */}
      <section className="relative border-b border-[#2A3A58] bg-[#0B1220]">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <img
            src={ARENA_BG_URL}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-[0.18]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B1220]/70 via-[#0B1220]/82 to-[#0B1220]" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-8"
            >
              <p className="text-sm font-medium text-[#D4A843]">
                कक्षा 8 ICSE हिंदी व्याकरण · {enabledCount} सक्रिय विषय · {ALL_QUESTIONS.length} प्रश्न
              </p>

              <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-[#F5F1E8] sm:text-5xl lg:text-6xl">
                व्याकरण महायुद्ध
              </h1>

              <p className="mt-3 font-display text-xl font-semibold text-[#E5BC5E] sm:text-2xl">
                खेलो, सीखो, जीतो!
              </p>

              <p className="mt-4 max-w-2xl text-base text-[#A8B3C7] sm:text-lg">
                संज्ञा से लेकर समास और वाक्य शुद्धि तक — पाँच अलग-अलग इंटरैक्टिव खेलों के साथ अपनी व्याकरण दक्षता को परखें और निखारें।
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onSelectMode('mahayuddh')}
                  className="inline-flex min-h-[48px] items-center gap-2.5 whitespace-nowrap rounded-md bg-[#D4A843] px-6 py-3 text-base font-bold text-[#0B1220] transition-colors hover:bg-[#E5BC5E]"
                >
                  <Swords className="h-5 w-5" />
                  <span>महायुद्ध खेलें</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectMode('practice')}
                  className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-md border border-[#2A3A58] bg-[#121B2E] px-6 py-3 text-base font-semibold text-[#F5F1E8] transition-colors hover:border-[#D4A843]/70 hover:bg-[#18233A]"
                >
                  <BookOpen className="h-5 w-5 text-[#D4A843]" />
                  <span>अभ्यास शुरू करें</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSound}
                  className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-md border border-[#2A3A58] bg-transparent px-4 py-3 text-sm font-medium text-[#A8B3C7] transition-colors hover:border-[#D4A843]/50 hover:text-[#F5F1E8]"
                  aria-label={progress.soundEnabled ? 'ध्वनि बंद करें' : 'ध्वनि चालू करें'}
                >
                  {progress.soundEnabled ? (
                    <>
                      <Volume2 className="h-4 w-4 text-[#D4A843]" />
                      <span>ध्वनि चालू</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-4 w-4" />
                      <span>ध्वनि बंद</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>

            {/* Clean unboxed personal summary panel */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-lg border border-[#2A3A58] bg-[#121B2E]/92 p-6 lg:col-span-4"
            >
              <div className="flex items-center justify-between border-b border-[#2A3A58] pb-3">
                <span className="font-display text-base font-semibold text-[#F5F1E8]">
                  आपका प्रदर्शन
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('leaderboard')}
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#D4A843] hover:text-[#E5BC5E]"
                >
                  <Trophy className="h-4 w-4" />
                  <span>तालिका</span>
                </button>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
                <div>
                  <dt className="text-xs text-[#A8B3C7]">महायुद्ध सर्वश्रेष्ठ</dt>
                  <dd className="mt-0.5 font-mono text-2xl font-semibold text-[#F5F1E8] tabular-nums">
                    {progress.personalBests.mahayuddh}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#A8B3C7]">समय चुनौती सर्वश्रेष्ठ</dt>
                  <dd className="mt-0.5 font-mono text-2xl font-semibold text-[#F5F1E8] tabular-nums">
                    {progress.personalBests.timeChallenge}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#A8B3C7]">कुल हल प्रश्न</dt>
                  <dd className="mt-0.5 font-mono text-2xl font-semibold text-[#F5F1E8] tabular-nums">
                    {progress.stats.totalQuestionsAnswered}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#A8B3C7]">सर्वोच्च श्रृंखला</dt>
                  <dd className="mt-0.5 font-mono text-2xl font-semibold text-[#D4A843] tabular-nums">
                    {progress.stats.bestStreakEver}
                  </dd>
                </div>
              </dl>

              <p className="mt-5 border-t border-[#2A3A58] pt-3 text-xs text-[#A8B3C7]">
                {Object.keys(progress.unlockedAchievements).length} / 6 उपलब्धियाँ अर्जित
                <span aria-hidden="true"> · </span>
                <button
                  type="button"
                  onClick={() => onNavigate('achievements')}
                  className="text-[#D4A843] underline-offset-4 hover:underline"
                >
                  देखें
                </button>
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Scoring system strip */}
      <section className="border-b border-[#2A3A58] bg-[#121B2E]/60">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-5 sm:px-6 md:grid-cols-6 lg:px-8">
          <div className="flex flex-col">
            <span className="text-xs text-[#A8B3C7]">सरल प्रश्न</span>
            <span className="font-mono text-lg font-semibold text-[#F5F1E8] tabular-nums">100 अंक</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-[#A8B3C7]">मध्यम प्रश्न</span>
            <span className="font-mono text-lg font-semibold text-[#F5F1E8] tabular-nums">150 अंक</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-[#A8B3C7]">कठिन प्रश्न</span>
            <span className="font-mono text-lg font-semibold text-[#F5F1E8] tabular-nums">200 अंक</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-[#A8B3C7]">3 लगातार सही</span>
            <span className="font-mono text-lg font-semibold text-[#D4A843] tabular-nums">1.25×</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-[#A8B3C7]">5 लगातार सही</span>
            <span className="font-mono text-lg font-semibold text-[#D4A843] tabular-nums">1.5×</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-[#A8B3C7]">10 लगातार सही</span>
            <span className="font-mono text-lg font-semibold text-[#D4A843] tabular-nums">2×</span>
          </div>
        </div>
      </section>

      {/* Five interactive game modes */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
              खेल के पाँच मोड
            </h2>
            <p className="mt-1 text-base text-[#A8B3C7]">
              अपनी पसंद का मोड चुनें — अभ्यास करें या प्रतिस्पर्धा में उतरें।
            </p>
          </div>
          <span className="text-sm text-[#A8B3C7]">कीबोर्ड शॉर्टकट: उत्तर के लिए 1–4 दबाएँ</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.mode}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => onSelectMode(item.mode)}
                className={`group flex h-full flex-col justify-between rounded-lg border p-6 text-left transition-colors ${
                  item.featured
                    ? 'border-[#D4A843]/60 bg-[#121B2E] hover:border-[#D4A843] hover:bg-[#18233A] md:col-span-2 lg:col-span-1'
                    : 'border-[#2A3A58] bg-[#121B2E] hover:border-[#D4A843]/60 hover:bg-[#18233A]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-medium text-[#D4A843] tabular-nums">
                      {item.num}.
                    </span>
                    <Icon className="h-5 w-5 text-[#D4A843]" />
                  </div>

                  <h3 className="mt-4 font-display text-xl font-bold text-[#F5F1E8]">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs text-[#A8B3C7]">{item.meta}</p>

                  <p className="mt-3 text-sm leading-relaxed text-[#A8B3C7]">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#2A3A58] pt-3 text-sm font-semibold text-[#D4A843]">
                  <span>शुरू करें</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Clean quiet footer */}
      <footer className="border-t border-[#2A3A58] bg-[#0B1220]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-[#A8B3C7] sm:flex-row sm:px-6 lg:px-8">
          <p>
            <strong className="font-semibold text-[#F5F1E8]">व्याकरण महायुद्ध</strong>
            <span aria-hidden="true"> · </span>
            कक्षा 8 ICSE हिंदी व्याकरण
          </p>
          <p className="font-medium text-[#D4A843]">Made by Pranay Vats (8C)</p>
        </div>
      </footer>
    </div>
  );
}
