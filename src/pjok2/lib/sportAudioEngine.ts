/**
 * Zero-dependency Web Speech + Web Audio engine for classroom PJOK 3D simulations.
 * Provides Indonesian voice narration, synthesized sport SFX, gentle focus music,
 * and a 1–8 gymnastics rhythm metronome. All state persists cleanly in localStorage.
 */

import { getSelectedTtsVoice, getTtsVoicePreset } from '../../utils/ttsVoices';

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

export type SportAvatarStyle = 'bu_guru' | 'pak_guru' | 'guru_pjok';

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
  private statusListeners = new Set<(info: { engine: 'ai' | 'browser' | null; code?: string; message?: string }) => void>();
  private lastEngineInfo: { engine: 'ai' | 'browser' | null; code?: string; message?: string } = { engine: null };
  private authTokenProvider: (() => Promise<string | null>) | null = null;
  private avatarStyle: SportAvatarStyle = 'guru_pjok';
  private audioCache = new Map<string, string>();
  private inFlightCache = new Map<string, Promise<{ blobUrl: string | null; code?: string; message?: string }>>();
  private activeAudio: HTMLAudioElement | null = null;
  private abortFetch: AbortController | null = null;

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

  private notifyStatus(info: { engine: 'ai' | 'browser' | null; code?: string; message?: string }): void {
    this.lastEngineInfo = info;
    this.statusListeners.forEach((fn) => {
      try {
        fn(info);
      } catch {
        // ignore listener error
      }
    });
  }

  subscribeEngineStatus(
    listener: (info: { engine: 'ai' | 'browser' | null; code?: string; message?: string }) => void,
  ): () => void {
    this.statusListeners.add(listener);
    listener(this.lastEngineInfo);
    return () => {
      this.statusListeners.delete(listener);
    };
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

  setAuthTokenProvider(provider: (() => Promise<string | null>) | null): void {
    this.authTokenProvider = provider;
  }

  setAvatarStyle(style: SportAvatarStyle): void {
    this.avatarStyle = style;
  }

  getAvatarStyle(): SportAvatarStyle {
    return this.avatarStyle;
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

  private speakWithBrowserFallback(
    clean: string,
    seq: number,
    options?: { rate?: number; pitch?: number; onStart?: () => void; onEnd?: () => void },
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (this.utteranceSeq === seq) {
        this.clearSafetyTimer();
        this.isSpeaking = false;
        this.notifySpeaking();
        options?.onEnd?.();
      }
      return;
    }
    const estMs = Math.min(13000, Math.max(2600, Math.round(clean.length * 82)));
    let ended = false;
    let started = false;
    const finish = () => {
      if (ended || this.utteranceSeq !== seq) return;
      ended = true;
      this.clearSafetyTimer();
      this.isSpeaking = false;
      this.notifySpeaking();
      options?.onEnd?.();
    };
    this.clearSafetyTimer();
    this.holdMaxUntil = Date.now() + estMs;
    this.safetyTimer = window.setTimeout(finish, estMs + 300);

    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'id-ID';
      u.rate = options?.rate ?? 0.95;
      const selectedVoiceId = getSelectedTtsVoice(this.avatarStyle);
      const preset = getTtsVoicePreset(selectedVoiceId);
      const isMale = preset ? preset.gender === 'male' : this.avatarStyle !== 'bu_guru';
      u.pitch =
        options?.pitch ??
        preset?.fallbackPitch ??
        (this.avatarStyle === 'bu_guru' ? 1.04 : this.avatarStyle === 'guru_pjok' ? 0.88 : 0.8);

      const voices = window.speechSynthesis.getVoices();
      const idVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('id'));
      const idVoice =
        idVoices.find((v) =>
          isMale
            ? /ardi|male|pria/i.test(v.name)
            : /gadis|damayanti|female/i.test(v.name),
        ) ||
        idVoices.find((v) => /google|natural|online|microsoft/i.test(v.name)) ||
        idVoices.find((v) => v.lang.toLowerCase() === 'id-id') ||
        idVoices[0];
      if (idVoice) u.voice = idVoice;

      u.onstart = () => {
        if (this.utteranceSeq !== seq) return;
        this.isSpeaking = true;
        this.speakStartedAt = Date.now();
        this.holdMaxUntil = Date.now() + estMs;
        this.notifySpeaking();
        if (!started) {
          started = true;
          options?.onStart?.();
        }
      };
      u.onend = finish;
      u.onerror = finish;

      window.speechSynthesis.speak(u);
      if (!started && this.utteranceSeq === seq) {
        // Safety trigger in case a browser delays or skips onstart
        window.setTimeout(() => {
          if (!started && !ended && this.utteranceSeq === seq) {
            started = true;
            options?.onStart?.();
          }
        }, 120);
      }
    } catch {
      finish();
    }
  }

  private playCachedBlob(
    blobUrl: string,
    seq: number,
    options?: { rate?: number; onStart?: () => void; onEnd?: () => void },
  ): void {
    let ended = false;
    let started = false;
    const finish = () => {
      if (ended || this.utteranceSeq !== seq) return;
      ended = true;
      if (this.activeAudio) {
        this.activeAudio = null;
      }
      this.clearSafetyTimer();
      this.isSpeaking = false;
      this.notifySpeaking();
      options?.onEnd?.();
    };

    try {
      const audio = new Audio(blobUrl);
      const rate = options?.rate ?? 1.0;
      audio.playbackRate = Math.max(0.75, Math.min(1.25, rate));
      this.activeAudio = audio;

      audio.onloadedmetadata = () => {
        if (this.utteranceSeq !== seq) return;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          const ms = Math.ceil((audio.duration / audio.playbackRate) * 1000) + 450;
          this.clearSafetyTimer();
          this.holdMaxUntil = Date.now() + ms;
          this.safetyTimer = window.setTimeout(finish, ms + 250);
        }
      };
      audio.onplay = () => {
        if (this.utteranceSeq !== seq) return;
        this.isSpeaking = true;
        this.speakStartedAt = Date.now();
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          const ms = Math.ceil((audio.duration / audio.playbackRate) * 1000) + 450;
          this.clearSafetyTimer();
          this.holdMaxUntil = Date.now() + ms;
          this.safetyTimer = window.setTimeout(finish, ms + 250);
        }
        this.notifySpeaking();
        if (!started) {
          started = true;
          options?.onStart?.();
        }
      };
      audio.onended = finish;
      audio.onerror = finish;

      audio.play().catch(() => {
        if (this.utteranceSeq === seq) {
          this.activeAudio = null;
          finish();
        }
      });
    } catch {
      finish();
    }
  }

  private cleanTextForTts(text: string): string {
    return text.replace(/[*#_`~]+/g, '').replace(/\s+/g, ' ').trim();
  }

  private buildCacheKey(clean: string): { cacheKey: string; selectedVoice: string; avatarStyle: SportAvatarStyle } {
    const avatarStyle = this.avatarStyle;
    const selectedVoice = getSelectedTtsVoice(avatarStyle);
    return {
      cacheKey: `${avatarStyle}:${selectedVoice}:${clean}`,
      selectedVoice,
      avatarStyle,
    };
  }

  isCached(text: string): boolean {
    const clean = this.cleanTextForTts(text);
    if (!clean) return false;
    return this.audioCache.has(this.buildCacheKey(clean).cacheKey);
  }

  private async fetchTtsBlob(
    clean: string,
    avatarStyle: SportAvatarStyle,
    selectedVoice: string,
    cacheKey: string,
  ): Promise<{ blobUrl: string | null; code?: string; message?: string }> {
    const cached = this.audioCache.get(cacheKey);
    if (cached) return { blobUrl: cached };

    const existing = this.inFlightCache.get(cacheKey);
    if (existing) return existing;

    const task = (async (): Promise<{ blobUrl: string | null; code?: string; message?: string }> => {
      if (!this.authTokenProvider) {
        return {
          blobUrl: null,
          code: 'NO_AUTH',
          message: 'Masuk dengan akun guru untuk memakai suara AI alami.',
        };
      }
      try {
        const token = await this.authTokenProvider();
        if (!token) {
          return {
            blobUrl: null,
            code: 'NO_AUTH',
            message: 'Masuk dengan akun guru untuk memakai suara AI alami.',
          };
        }
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            text: clean.slice(0, 2400),
            avatarStyle,
            voice: selectedVoice,
          }),
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          audioBase64?: string;
          mimeType?: string;
          code?: string;
          error?: string;
        } | null;

        if (!res.ok || !data?.ok || !data.audioBase64) {
          return {
            blobUrl: null,
            code: data?.code || `HTTP_${res.status}`,
            message:
              data?.code === 'NO_GEMINI_KEY'
                ? 'Suara AI Gemini belum aktif pada akun/server ini (sementara memakai suara browser cadangan).'
                : data?.error || 'Suara AI sedang sibuk (sementara memakai suara browser cadangan).',
          };
        }

        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blobUrl = URL.createObjectURL(
          new Blob([bytes], { type: data.mimeType || 'audio/wav' }),
        );
        if (this.audioCache.size > 60) {
          const oldestKey = this.audioCache.keys().next().value;
          if (oldestKey) {
            const oldUrl = this.audioCache.get(oldestKey);
            if (oldUrl) URL.revokeObjectURL(oldUrl);
            this.audioCache.delete(oldestKey);
          }
        }
        this.audioCache.set(cacheKey, blobUrl);
        return { blobUrl };
      } catch {
        return {
          blobUrl: null,
          code: 'NETWORK_ERROR',
          message: 'Tidak dapat terhubung ke layanan suara AI (sementara memakai suara browser cadangan).',
        };
      } finally {
        this.inFlightCache.delete(cacheKey);
      }
    })();

    this.inFlightCache.set(cacheKey, task);
    return task;
  }

  /** Preloads TTS audio into the shared cache without interrupting active playback. */
  async preload(text: string): Promise<boolean> {
    const clean = this.cleanTextForTts(text);
    if (!clean || !this.authTokenProvider) return false;
    const { cacheKey, selectedVoice, avatarStyle } = this.buildCacheKey(clean);
    if (this.audioCache.has(cacheKey)) return true;
    const result = await this.fetchTtsBlob(clean, avatarStyle, selectedVoice, cacheKey);
    return Boolean(result.blobUrl);
  }

  /** Speaks Indonesian text using the same natural Gemini AI teacher voice (/api/tts) as Slide Presenter. */
  speak(
    text: string,
    options?: {
      force?: boolean;
      rate?: number;
      pitch?: number;
      syncHold?: boolean;
      skipAiTts?: boolean;
      onStart?: () => void;
      onEnd?: () => void;
    },
  ): void {
    const clean = this.cleanTextForTts(text);
    if (!clean) {
      options?.onEnd?.();
      return;
    }

    const now = Date.now();
    const force = options?.force ?? false;
    if (!force && clean === this.lastSpoken && now - this.lastSpokenAt < 2500) {
      return;
    }

    // Stop any previous audio or in-flight request cleanly
    this.cancelActiveMedia();

    this.lastSpoken = clean;
    this.lastSpokenAt = now;
    const seq = ++this.utteranceSeq;
    const wantHold = Boolean(options?.syncHold);
    const estMs = Math.min(20000, Math.max(4500, Math.round(clean.length * 105)));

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
      options?.onEnd?.();
    };
    this.safetyTimer = window.setTimeout(finish, estMs + 500);

    // Fast path for rapid 1-8 rhythm beat counting
    if (options?.skipAiTts) {
      this.notifyStatus({ engine: 'browser' });
      this.speakWithBrowserFallback(clean, seq, options);
      return;
    }

    const { cacheKey, selectedVoice, avatarStyle } = this.buildCacheKey(clean);
    const cachedUrl = this.audioCache.get(cacheKey);
    if (cachedUrl) {
      this.notifyStatus({ engine: 'ai' });
      this.playCachedBlob(cachedUrl, seq, options);
      return;
    }

    if (!this.authTokenProvider) {
      this.notifyStatus({
        engine: 'browser',
        code: 'NO_AUTH',
        message: 'Masuk dengan akun guru untuk memakai suara AI alami.',
      });
      this.speakWithBrowserFallback(clean, seq, options);
      return;
    }

    void (async () => {
      const result = await this.fetchTtsBlob(clean, avatarStyle, selectedVoice, cacheKey);
      if (this.utteranceSeq !== seq) return;
      if (!result.blobUrl) {
        this.notifyStatus({
          engine: 'browser',
          code: result.code,
          message: result.message,
        });
        this.speakWithBrowserFallback(clean, seq, options);
        return;
      }
      this.notifyStatus({ engine: 'ai' });
      this.playCachedBlob(result.blobUrl, seq, options);
    })();
  }

  private cancelActiveMedia(): void {
    if (this.abortFetch) {
      this.abortFetch.abort();
      this.abortFetch = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // noop
      }
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // noop
      }
    }
  }

  stopSpeech(): void {
    this.utteranceSeq += 1;
    this.cancelActiveMedia();
    this.releaseHold();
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
        this.speak(BEAT_WORDS[beatNum - 1], {
          force: true,
          rate: 1.18,
          pitch: beatNum === 1 ? 1.08 : 1.0,
          skipAiTts: true,
        });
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
