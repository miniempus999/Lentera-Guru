/**
 * Zero-dependency Web Speech + Web Audio engine for classroom PJOK 3D simulations.
 * Provides Indonesian voice narration, synthesized sport SFX, gentle focus music,
 * and a 1–8 gymnastics rhythm metronome. All state persists cleanly in localStorage.
 */

export type SportSfxKind =
  | 'whistle'
  | 'hit_soft'
  | 'hit_hard'
  | 'racket'
  | 'bounce'
  | 'chime'
  | 'beat'
  | 'beat_accent';

export type SportSlug =
  | 'senam_lantai'
  | 'bulu_tangkis'
  | 'atletik'
  | 'bola_voli'
  | 'sepak_bola'
  | 'bola_basket';

const BEAT_WORDS = ['Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan'];

class SportAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicActive = false;

  private rhythmTimer: number | null = null;
  private rhythmBeat = 0;
  private rhythmActive = false;
  private rhythmVoice = true;
  private rhythmListener: ((beat: number) => void) | null = null;

  private lastSpoken = '';
  private lastSpokenAt = 0;

  private isSpeaking = false;
  private syncHoldEnabled = false;
  private voiceEnabled = false;
  private speakStartedAt = 0;
  private holdMaxUntil = 0;
  private phaseGraceUntil = 0;
  private utteranceSeq = 0;
  private safetyTimer: number | null = null;
  private speakingListeners = new Set<(speaking: boolean) => void>();

  private notifySpeaking(): void {
    const val = this.isSpeaking;
    this.speakingListeners.forEach((fn) => {
      try {
        fn(val);
      } catch {
        // ignore listener error
      }
    });
  }

  private clearSafetyTimer(): void {
    if (this.safetyTimer !== null) {
      window.clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
  }

  setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.phaseGraceUntil = 0;
    }
  }

  /** Arms a brief grace window when a 3D phase flips so React can start speech before the next phase runs away. */
  notifyPhaseChange(): void {
    if (!this.voiceEnabled || this.rhythmActive) return;
    this.phaseGraceUntil = Date.now() + 260;
  }

  subscribeSpeaking(listener: (speaking: boolean) => void): () => void {
    this.speakingListeners.add(listener);
    listener(this.isSpeaking);
    return () => {
      this.speakingListeners.delete(listener);
    };
  }

  isCurrentlySpeaking(): boolean {
    if (this.isSpeaking && Date.now() >= this.holdMaxUntil) {
      this.isSpeaking = false;
      this.clearSafetyTimer();
    }
    return this.isSpeaking;
  }

  /**
   * True when the simulation should pause right at the END of the current phase
   * until the narrator finishes reading that exact phase's explanation.
   * This allows every phase (even 0.50s smash/block!) to animate smoothly start-to-finish
   * and NEVER advance to the next phase ahead of the voice.
   */
  isHoldingPhaseEnd(): boolean {
    if (!this.voiceEnabled || this.rhythmActive) return false;
    const now = Date.now();
    if (this.isSpeaking && this.syncHoldEnabled) {
      if (now >= this.holdMaxUntil) {
        this.isSpeaking = false;
        this.clearSafetyTimer();
        this.notifySpeaking();
        return false;
      }
      return true;
    }
    return now < this.phaseGraceUntil;
  }

  /**
   * Returns true while voice narration is still reading the current phase after
   * a brief initial action window (used by continuous-time 3D views).
   */
  shouldHoldAnimation(): boolean {
    if (!this.syncHoldEnabled || !this.isSpeaking || this.rhythmActive) return false;
    const now = Date.now();
    if (now >= this.holdMaxUntil) {
      this.isSpeaking = false;
      this.clearSafetyTimer();
      this.notifySpeaking();
      return false;
    }
    return now - this.speakStartedAt > 420;
  }

  releaseHold(): void {
    this.syncHoldEnabled = false;
    this.isSpeaking = false;
    this.phaseGraceUntil = 0;
    this.clearSafetyTimer();
    this.notifySpeaking();
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** Speaks Indonesian text using the browser's built-in SpeechSynthesis. */
  speak(
    text: string,
    options?: { force?: boolean; rate?: number; pitch?: number; syncHold?: boolean },
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const clean = text.trim();
    if (!clean) return;

    const now = Date.now();
    const force = options?.force ?? false;
    if (!force && clean === this.lastSpoken && now - this.lastSpokenAt < 2500) {
      return;
    }

    this.lastSpoken = clean;
    this.lastSpokenAt = now;
    const seq = ++this.utteranceSeq;
    const wantHold = Boolean(options?.syncHold);
    const estMs = Math.min(11500, Math.max(2600, Math.round(clean.length * 82)));

    this.clearSafetyTimer();
    this.syncHoldEnabled = wantHold;
    this.isSpeaking = true;
    this.speakStartedAt = now;
    this.holdMaxUntil = now + estMs;
    this.notifySpeaking();

    const finish = () => {
      if (this.utteranceSeq !== seq) return;
      this.clearSafetyTimer();
      this.isSpeaking = false;
      this.notifySpeaking();
    };

    this.safetyTimer = window.setTimeout(finish, estMs + 150);

    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'id-ID';
      u.rate = options?.rate ?? 1.06;
      u.pitch = options?.pitch ?? 1.0;

      const voices = window.speechSynthesis.getVoices();
      const idVoice =
        voices.find((v) => v.lang.toLowerCase() === 'id-id') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('id'));
      if (idVoice) u.voice = idVoice;

      u.onstart = () => {
        if (this.utteranceSeq !== seq) return;
        this.isSpeaking = true;
        this.speakStartedAt = Date.now();
        this.holdMaxUntil = Date.now() + estMs;
      };
      u.onend = finish;
      u.onerror = finish;

      window.speechSynthesis.speak(u);
    } catch {
      finish();
    }
  }

  stopSpeech(): void {
    this.utteranceSeq += 1;
    this.releaseHold();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // noop
      }
    }
  }

  /** Plays realistic offline-synthesized sport SFX. */
  playSfx(kind: SportSfxKind): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      if (kind === 'whistle') {
        // Classic referee pea-whistle chirp with subtle trill
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2680, now);
        osc.frequency.exponentialRampToValueAtTime(2740, now + 0.08);
        osc.frequency.setValueAtTime(2710, now + 0.25);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(34, now);
        lfoGain.gain.setValueAtTime(85, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
        gain.gain.setValueAtTime(0.1, now + 0.22);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.38);
        lfo.stop(now + 0.38);
        return;
      }

      if (kind === 'racket') {
        // Crisp badminton string snap
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.055);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
        return;
      }

      if (kind === 'bounce') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.11);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
        return;
      }

      if (kind === 'hit_soft' || kind === 'hit_hard') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(kind === 'hit_hard' ? 235 : 185, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.09);
        gain.gain.setValueAtTime(kind === 'hit_hard' ? 0.22 : 0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
        return;
      }

      if (kind === 'chime') {
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.065);
          gain.gain.setValueAtTime(0.001, now + i * 0.065);
          gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.065 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.065);
          osc.stop(now + i * 0.065 + 0.22);
        });
        return;
      }

      if (kind === 'beat' || kind === 'beat_accent') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(kind === 'beat_accent' ? 920 : 620, now);
        osc.frequency.exponentialRampToValueAtTime(kind === 'beat_accent' ? 420 : 290, now + 0.045);
        gain.gain.setValueAtTime(kind === 'beat_accent' ? 0.18 : 0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.075);
      }
    } catch {
      // Ignore Web Audio blocks
    }
  }

  playSportTransitionSfx(sport: SportSlug, isAlert: boolean): void {
    if (isAlert) {
      this.playSfx('whistle');
      return;
    }
    switch (sport) {
      case 'bulu_tangkis':
        this.playSfx('racket');
        break;
      case 'bola_basket':
        this.playSfx('bounce');
        break;
      case 'senam_lantai':
        this.playSfx('chime');
        break;
      case 'atletik':
        this.playSfx('hit_soft');
        break;
      case 'sepak_bola':
      case 'bola_voli':
        this.playSfx('hit_hard');
        break;
    }
  }

  /** Soft upbeat pentatonic marimba loop (~104 BPM) for classroom focus & warm-up. */
  startMusic(): void {
    if (this.musicActive) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    this.musicActive = true;
    const melody = [
      523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33,
      523.25, 0, 440.0, 523.25, 659.25, 0, 587.33, 0,
    ];
    const bass = [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 110.0, 146.83];

    const tick = () => {
      if (!this.musicActive) return;
      const c = this.ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const idx = this.musicStep % melody.length;
      const freq = melody[idx];
      if (freq > 0) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.042, now + 0.018);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      }
      if (idx % 2 === 0) {
        const bf = bass[(idx / 2) % bass.length];
        const bOsc = c.createOscillator();
        const bGain = c.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bf, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.exponentialRampToValueAtTime(0.036, now + 0.025);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        bOsc.connect(bGain);
        bGain.connect(c.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.45);
      }
      this.musicStep += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 288);
  }

  stopMusic(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  isMusicActive(): boolean {
    return this.musicActive;
  }

  /** Gymnastics & warm-up 1–8 rhythmic count (woodblock beat + Indonesian count). */
  startRhythm(bpm: number, withVoice: boolean, onBeat: (beat: number) => void): void {
    this.stopRhythm();
    this.rhythmActive = true;
    this.rhythmVoice = withVoice;
    this.rhythmListener = onBeat;
    this.rhythmBeat = 0;

    const intervalMs = Math.max(420, Math.round(60000 / bpm));
    const step = () => {
      if (!this.rhythmActive) return;
      const beatNum = (this.rhythmBeat % 8) + 1;
      this.playSfx(beatNum === 1 ? 'beat_accent' : 'beat');
      this.rhythmListener?.(beatNum);
      if (this.rhythmVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        this.speak(BEAT_WORDS[beatNum - 1], { force: true, rate: 1.18, pitch: beatNum === 1 ? 1.08 : 1.0 });
      }
      this.rhythmBeat += 1;
    };

    step();
    this.rhythmTimer = window.setInterval(step, intervalMs);
  }

  setRhythmVoice(enabled: boolean): void {
    this.rhythmVoice = enabled;
  }

  stopRhythm(): void {
    this.rhythmActive = false;
    this.rhythmListener = null;
    if (this.rhythmTimer !== null) {
      window.clearInterval(this.rhythmTimer);
      this.rhythmTimer = null;
    }
  }

  isRhythmActive(): boolean {
    return this.rhythmActive;
  }
}

export const sportAudio = new SportAudioEngine();
