import type { EnemyType, PickupType } from './types';

class ArcadeSound {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.buildNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private playNoise(
    duration: number,
    volume: number,
    filterFreq: number,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0
  ): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public playSwing(): void {
    this.playNoise(0.09, 0.14, 1400, 'highpass');
    this.playTone(320, 140, 0.08, 'triangle', 0.07);
  }

  public playPunchHit(comboStep: number): void {
    const pitchBoost = comboStep === 3 ? 1.25 : comboStep === 2 ? 1.08 : 1;
    this.playTone(170 * pitchBoost, 48, 0.12, 'sawtooth', 0.22);
    this.playNoise(0.09, 0.26, 950 * pitchBoost, 'bandpass');
    if (comboStep >= 3) {
      this.playTone(340, 90, 0.16, 'square', 0.14);
    }
  }

  public playPipeHit(): void {
    this.playTone(620, 290, 0.18, 'square', 0.16);
    this.playTone(940, 460, 0.14, 'triangle', 0.14);
    this.playNoise(0.11, 0.24, 1600, 'bandpass');
  }

  public playGunshot(): void {
    this.playNoise(0.13, 0.32, 1100, 'lowpass');
    this.playTone(260, 52, 0.1, 'sawtooth', 0.22);
  }

  public playJump(): void {
    this.playTone(190, 440, 0.13, 'triangle', 0.12);
  }

  public playSpecial(): void {
    this.playNoise(0.28, 0.22, 1300, 'bandpass');
    this.playTone(240, 620, 0.14, 'sawtooth', 0.16);
    this.playTone(580, 180, 0.18, 'sawtooth', 0.14, 0.12);
  }

  public playPlayerHurt(): void {
    this.playTone(185, 68, 0.17, 'sawtooth', 0.22);
    this.playNoise(0.12, 0.2, 550, 'lowpass');
  }

  public playPropBreak(isMetal: boolean): void {
    if (isMetal) {
      this.playTone(440, 160, 0.22, 'square', 0.16);
      this.playNoise(0.22, 0.25, 1900, 'bandpass');
    } else {
      this.playTone(190, 75, 0.14, 'triangle', 0.18);
      this.playNoise(0.16, 0.26, 750, 'lowpass');
    }
  }

  public playPickup(type: PickupType): void {
    if (type === 'meat') {
      this.playTone(440, 523, 0.08, 'square', 0.11, 0);
      this.playTone(523, 659, 0.09, 'square', 0.11, 0.07);
      this.playTone(659, 880, 0.14, 'square', 0.12, 0.14);
    } else if (type === 'pistol') {
      this.playTone(620, 880, 0.06, 'square', 0.11, 0);
      this.playNoise(0.05, 0.16, 2600, 'highpass', 0.05);
    } else {
      this.playTone(390, 680, 0.1, 'triangle', 0.14, 0);
      this.playTone(580, 780, 0.11, 'square', 0.1, 0.07);
    }
  }

  public playDinoRoar(type: EnemyType): void {
    switch (type) {
      case 'punk':
        this.playTone(230, 145, 0.11, 'square', 0.12);
        this.playNoise(0.08, 0.12, 950, 'bandpass');
        break;
      case 'soldier':
        this.playTone(175, 96, 0.16, 'sawtooth', 0.16);
        this.playNoise(0.11, 0.15, 2400, 'highpass', 0.03);
        break;
      case 'velociraptor':
        this.playTone(760, 420, 0.14, 'sawtooth', 0.11);
        break;
      case 'dilophosaurus':
        this.playNoise(0.16, 0.18, 2200, 'bandpass');
        this.playTone(520, 310, 0.13, 'triangle', 0.1);
        break;
      case 'triceratops':
        this.playTone(135, 72, 0.28, 'sawtooth', 0.18);
        this.playNoise(0.22, 0.15, 420, 'lowpass');
        break;
      case 'pteranodon':
        this.playTone(1240, 640, 0.22, 'sawtooth', 0.11);
        break;
      case 'trex':
        this.playTone(150, 46, 0.55, 'sawtooth', 0.28);
        this.playTone(95, 38, 0.6, 'square', 0.18, 0.04);
        this.playNoise(0.45, 0.24, 520, 'lowpass');
        break;
    }
  }

  public playShockwave(): void {
    this.playTone(115, 32, 0.35, 'sawtooth', 0.28);
    this.playNoise(0.32, 0.3, 360, 'lowpass');
  }

  public playGoChime(): void {
    this.playTone(587, 587, 0.09, 'square', 0.11, 0);
    this.playTone(880, 880, 0.14, 'square', 0.12, 0.11);
  }

  public playVictory(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, idx === 3 ? 0.34 : 0.11, 'square', 0.12, idx * 0.11);
    });
  }

  public playGameOver(): void {
    const notes = [392, 349, 311, 261];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, idx === 3 ? 0.38 : 0.13, 'sawtooth', 0.13, idx * 0.13);
    });
  }
}

export const sound = new ArcadeSound();
