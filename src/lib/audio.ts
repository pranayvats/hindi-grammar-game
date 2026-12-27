/**
 * Lightweight Web Audio API synthesizer for UI & gameplay sound effects.
 * Zero external audio files, zero network cost, strictly unlocked on user interaction.
 */

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = true;
  private volume = 0.6;

  configure(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(enabled ? this.volume : 0, this.ctx.currentTime, 0.015);
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      const limiter = this.ctx.createDynamicsCompressor();
      this.master.connect(limiter);
      limiter.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainFactor = 0.25,
    delaySec = 0,
    endFreq?: number,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    const peak = Math.max(0.001, gainFactor);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.master!);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  click() {
    this.playTone(520, 0.055, 'triangle', 0.12, 0, 420);
  }

  correct() {
    this.playTone(523.25, 0.12, 'triangle', 0.2, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.22, 0.08);
  }

  incorrect() {
    this.playTone(230, 0.16, 'sawtooth', 0.1, 0, 175);
    this.playTone(185, 0.2, 'triangle', 0.12, 0.1, 145);
  }

  countdownTick(isFinalGo = false) {
    if (isFinalGo) {
      this.playTone(784, 0.22, 'triangle', 0.24, 0);
      this.playTone(1046.5, 0.28, 'sine', 0.2, 0.05);
    } else {
      this.playTone(440, 0.09, 'sine', 0.16, 0);
    }
  }

  matchComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.2, idx * 0.09);
    });
  }

  achievement() {
    const notes = [659.25, 783.99, 987.77, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'sine', 0.22, idx * 0.075);
    });
  }
}

export const gameAudio = new GameAudioEngine();

