import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { gameAudio } from '../lib/audio';

interface CountdownOverlayProps {
  modeLabel: string;
  onComplete: () => void;
}

export function CountdownOverlay({ modeLabel, onComplete }: CountdownOverlayProps) {
  const [step, setStep] = useState(3);

  useEffect(() => {
    if (step > 0) {
      gameAudio.countdownTick(false);
    } else if (step === 0) {
      gameAudio.countdownTick(true);
    }

    const timeout = window.setTimeout(
      () => {
        if (step <= 0) {
          onComplete();
        } else {
          setStep((prev) => prev - 1);
        }
      },
      step === 0 ? 550 : 750,
    );

    return () => window.clearTimeout(timeout);
  }, [step, onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1220]/96 jaali-pattern"
      role="status"
      aria-live="assertive"
    >
      <p className="text-sm font-medium text-[#D4A843]">{modeLabel} प्रारंभ होने वाला है</p>
      <div className="mt-6 flex h-36 w-36 items-center justify-center rounded-lg border border-[#D4A843]/50 bg-[#121B2E]">
        <AnimatePresence mode="wait">
          <motion.span
            key={step}
            initial={{ opacity: 0, scale: 0.65 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.25 }}
            transition={{ duration: 0.25 }}
            className={`font-display font-extrabold tabular-nums ${
              step === 0 ? 'text-4xl text-[#D4A843]' : 'text-7xl text-[#F5F1E8]'
            }`}
          >
            {step === 0 ? 'शुरू!' : step}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
