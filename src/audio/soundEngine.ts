import { loadMutedPreference, saveMutedPreference } from '../engine/storage';

type AudioContextConstructor = typeof AudioContext;

function getAudioContextClass(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & { webkitAudioContext?: AudioContextConstructor };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

class EscalationSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimerId: number | null = null;
  private musicStep = 0;
  private musicStarted = false;
  private muted: boolean = loadMutedPreference();
  private lastSliderTickMs = 0;
  private visibilityBound = false;
  private ladderRung = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    saveMutedPreference(nextMuted);

    if (!this.ctx || !this.masterGain) {
      if (!nextMuted) {
        this.unlockAndStartAmbient();
      }
      return;
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(nextMuted ? 0 : 1, now + 0.1);

    if (!nextMuted && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public toggleMuted(): boolean {
    const next = !this.muted;
    this.setMuted(next);
    if (!next) {
      this.playChipTap();
    }
    return next;
  }

  /**
   * Call inside any direct user gesture (e.g., "PLAY TODAY'S LADDER") to satisfy
   * browser autoplay rules and start the subtle dark-ambient harmonic drone.
   */
  public unlockAndStartAmbient(): void {
    const AudioCtx = getAudioContextClass();
    if (!AudioCtx) return;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);
        this.bindVisibilityLifecycle();
      }

      if (this.ctx.state === 'suspended' && !this.muted) {
        void this.ctx.resume();
      }

      if (!this.musicStarted && this.ctx && this.masterGain) {
        this.startMusicLoop();
      }
    } catch {
      // Gracefully degrade if Web Audio is blocked
    }
  }

  private bindVisibilityLifecycle(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        if (this.ctx.state === 'running') {
          void this.ctx.suspend();
        }
      } else if (!this.muted && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    });
  }

  /**
   * Plays a cozy, zero-buzz retro pixel chiptune music-box loop in D major pentatonic
   * (4-bar progression: Dmaj7 -> Bm7 -> Gmaj7 -> A6) using short plucked notes.
   */
  private startMusicLoop(): void {
    if (this.musicStarted || typeof window === 'undefined') return;
    this.musicStarted = true;

    // 4 chords x 8 eighth-note steps = 32-step gentle retro melody loop
    // Frequencies (Hz): warm mid-register notes that sound clean on laptop & phone speakers
    const chords: Array<{ bass: number; arp: number[] }> = [
      // Bar 1: Dmaj7 (D3 bass, D4 F#4 A4 C#5 A4 F#4 E5 A4)
      { bass: 146.83, arp: [293.66, 369.99, 440.0, 554.37, 440.0, 369.99, 659.25, 440.0] },
      // Bar 2: Bm7 (B2 bass, B3 D4 F#4 A4 F#4 D4 E4 F#4)
      { bass: 123.47, arp: [246.94, 293.66, 369.99, 440.0, 369.99, 293.66, 329.63, 369.99] },
      // Bar 3: Gmaj7 (G3 bass, G4 B4 D5 F#5 D5 B4 A4 B4)
      { bass: 196.0, arp: [392.0, 493.88, 587.33, 739.99, 587.33, 493.88, 440.0, 493.88] },
      // Bar 4: A6 (A2 bass, A3 C#4 E4 F#4 E4 C#4 D4 E4)
      { bass: 110.0, arp: [220.0, 277.18, 329.63, 369.99, 329.63, 277.18, 293.66, 329.63] },
    ];

    const triggerPluck = (
      freq: number,
      volume: number,
      durationSec: number,
      wave: OscillatorType,
    ) => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') {
        return;
      }
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400 + this.ladderRung * 80, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    };

    const tick = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;

      const barIdx = Math.floor(this.musicStep / 8) % chords.length;
      const beatIdx = this.musicStep % 8;
      const bar = chords[barIdx];

      // Gentle retro music-box lead pluck
      const leadFreq = bar.arp[beatIdx];
      const accent = beatIdx === 0 || beatIdx === 4 ? 0.032 : 0.022;
      triggerPluck(leadFreq, accent, 0.28, 'triangle');

      // Soft warm plucked bass on beat 0 and beat 4 (no continuous buzz!)
      if (beatIdx === 0 || beatIdx === 4) {
        triggerPluck(bar.bass, 0.026, 0.36, 'sine');
      }

      this.musicStep = (this.musicStep + 1) % 32;
    };

    // ~96 BPM eighth-note pulse (310ms)
    this.musicTimerId = window.setInterval(tick, 310);
    tick();
  }

  public setLadderRung(questionIndex: number): void {
    this.ladderRung = Math.max(0, Math.min(9, questionIndex));
  }

  public dispose(): void {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private ensureReady(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      this.unlockAndStartAmbient();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playStartRun(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const freqs = [146.83, 220.0, 329.63]; // D3, A3, E4
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
      gain.gain.linearRampToValueAtTime(0.055, now + idx * 0.045 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.36);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.38);
    });
  }

  public playSliderTick(): void {
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - this.lastSliderTickMs < 42) return;
    this.lastSliderTickMs = perfNow;

    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.018);

    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.022);
  }

  public playChipTap(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.035);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playLockWager(isAllIn = false): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Low vault lock thump
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(124, now);
    sub.frequency.exponentialRampToValueAtTime(52, now + 0.15);

    subGain.gain.setValueAtTime(0.11, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.18);

    // Brass latch click
    const latch = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(isAllIn ? 587.33 : 440, now + 0.015);

    latchGain.gain.setValueAtTime(isAllIn ? 0.065 : 0.045, now + 0.015);
    latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    latch.connect(latchGain);
    latchGain.connect(this.masterGain);
    latch.start(now + 0.015);
    latch.stop(now + 0.14);
  }

  public playCountdownTick(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.025);

    gain.gain.setValueAtTime(0.042, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playCorrectWager(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Warm D-major9 ascending brass arpeggio (D4, F#4, A4, E5)
    const notes = [293.66, 369.99, 440.0, 659.25];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.068, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playCorrectNeutral(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Crisp 2-note fifth (D4 -> A4) for 0-wager or +10 Comeback win
    const notes = [293.66, 440.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playWrong(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const notes = [146.83, 130.81]; // D3 -> C3 muted drop
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(360, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playBailOut(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Resolving sealed chord (D3 + A3 + F#4)
    const chord = [146.83, 220.0, 369.99];
    chord.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  public playCopyConfirm(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [880, 1174.66].forEach((freq, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.04, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }
}

export const soundEngine = new EscalationSoundEngine();
