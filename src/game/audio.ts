class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public masterVolume = 0.8;

  private ensureContext(): AudioContext | null {
    if (this.muted || this.masterVolume <= 0) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const scaledVol = Math.max(0.001, volume * this.masterVolume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(scaledVol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click() {
    this.playTone(540, 760, 0.06, 'triangle', 0.06);
  }

  public jump() {
    this.playTone(230, 560, 0.13, 'square', 0.065);
  }

  public coin() {
    this.playTone(987.77, 987.77, 0.07, 'square', 0.07, 0);
    this.playTone(1318.51, 1318.51, 0.18, 'square', 0.07, 0.065);
  }

  public slash() {
    this.playTone(460, 140, 0.09, 'sawtooth', 0.055);
  }

  public hitEnemy() {
    this.playTone(190, 75, 0.12, 'triangle', 0.11);
    this.playTone(320, 110, 0.08, 'square', 0.06, 0.02);
  }

  public enemyDefeated() {
    this.playTone(260, 520, 0.12, 'square', 0.07);
    this.playTone(520, 780, 0.14, 'square', 0.06, 0.08);
  }

  public blockBump() {
    this.playTone(160, 260, 0.09, 'triangle', 0.09);
  }

  public brickBreak() {
    this.playTone(180, 70, 0.14, 'sawtooth', 0.08);
  }

  public heal() {
    this.playTone(523.25, 659.25, 0.1, 'triangle', 0.08, 0);
    this.playTone(659.25, 783.99, 0.12, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 1046.5, 0.18, 'triangle', 0.08, 0.16);
  }

  public playerHurt() {
    this.playTone(210, 85, 0.22, 'sawtooth', 0.1);
  }

  public stageClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.16, 'square', 0.07, idx * 0.1);
    });
  }
}

export const sound = new SoundEngine();
