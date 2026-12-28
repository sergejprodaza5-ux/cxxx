export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 5;
    compressor.connect(this.ctx.destination);

    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.65;
    this.master.connect(compressor);

    // Pre-generate 1.5s white noise buffer for explosions & bursts
    const len = Math.floor(this.ctx.sampleRate * 1.5);
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.65, this.ctx.currentTime, 0.03);
    }
  }

  public playCannon(heavy = false): void {
    if (this.muted || !this.ctx || !this.master || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    // Punchy sub thump
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 128 : 155, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + (heavy ? 0.42 : 0.28));
    og.gain.setValueAtTime(0.95, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.48 : 0.32));
    osc.connect(og).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.52);

    // Muzzle blast crack
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(heavy ? 1200 : 1850, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + 0.45);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.65, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    src.connect(filter).connect(ng).connect(this.master);
    src.start(t);
    src.stop(t + 0.5);

    // Subtle metallic breech click
    const click = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(620, t + 0.06);
    click.frequency.exponentialRampToValueAtTime(180, t + 0.11);
    cg.gain.setValueAtTime(0.08, t + 0.06);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    click.connect(cg).connect(this.master);
    click.start(t + 0.06);
    click.stop(t + 0.13);
  }

  public playWhistle(duration: number): void {
    if (this.muted || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const dur = Math.min(2.2, Math.max(0.35, duration));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.045, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  public playExplosion(scale = 1): void {
    if (this.muted || !this.ctx || !this.master || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const vol = Math.min(1.0, 0.52 * scale);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(95, t + 0.65 * Math.min(1.5, scale));
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.72 * Math.min(1.5, scale));
    src.connect(lp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 1.15);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(84, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 0.38);
    sg.gain.setValueAtTime(vol * 0.85, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    sub.connect(sg).connect(this.master);
    sub.start(t);
    sub.stop(t + 0.46);
  }

  public playArmorPing(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, t);
    osc.frequency.exponentialRampToValueAtTime(480, t + 0.16);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  public playMG(): void {
    if (this.muted || !this.ctx || !this.master || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.085, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.055);
  }

  public playClick(pitch = 520): void {
    if (this.muted || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, t + 0.055);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  public playWaveHorn(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    for (const freq of [196, 293.66]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 620;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(lp).connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.68);
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
    }
  }
}
