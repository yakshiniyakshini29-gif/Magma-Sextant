class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.ambienceNodes = null;
    this.lastAlarmAt = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this.ambienceNodes) {
      this.startAmbience();
    }
  }

  setSettings({ sfx, music }) {
    if (typeof sfx === 'boolean') this.sfxEnabled = sfx;
    if (typeof music === 'boolean') {
      this.musicEnabled = music;
      if (this.musicEnabled) {
        this.init();
        this.startAmbience();
      } else {
        this.stopAmbience();
      }
    }
  }

  startAmbience() {
    if (!this.ctx || !this.musicEnabled || this.ambienceNodes) return;
    try {
      const now = this.ctx.currentTime;
      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.08, now + 1.5);
      master.connect(this.ctx.destination);

      // Deep volcanic drone
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(48, now);

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(72, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);

      // Subtle slow LFO modulating filter cutoff for breathing magma feel
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.18, now);
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(45, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      // Filtered pink-ish noise buffer for geothermal wind/rumble
      const bufSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.06;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(110, now);
      noiseFilter.Q.setValueAtTime(1.4, now);

      const droneGain = this.ctx.createGain();
      droneGain.gain.setValueAtTime(0.45, now);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(droneGain);
      droneGain.connect(master);

      noise.connect(noiseFilter);
      noiseFilter.connect(master);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);
      noise.start(now);

      this.ambienceNodes = { master, osc1, osc2, lfo, noise };
    } catch {
      // Ignore WebAudio restrictions before user gesture
    }
  }

  stopAmbience() {
    if (!this.ambienceNodes || !this.ctx) return;
    try {
      const { master, osc1, osc2, lfo, noise } = this.ambienceNodes;
      const now = this.ctx.currentTime;
      master.gain.setTargetAtTime(0.0001, now, 0.15);
      setTimeout(() => {
        try {
          osc1.stop();
          osc2.stop();
          lfo.stop();
          noise.stop();
          master.disconnect();
        } catch {}
      }, 450);
    } catch {}
    this.ambienceNodes = null;
  }

  playTone(freq, duration = 0.12, type = 'sine', volume = 0.15, slideTo = null) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(520, 0.06, 'triangle', 0.1, 360);
  }

  playMine(resourceType = 'stone') {
    if (resourceType === 'crystals') {
      this.playTone(880, 0.14, 'sine', 0.14, 1320);
    } else if (resourceType === 'iron') {
      this.playTone(640, 0.1, 'square', 0.09, 420);
    } else if (resourceType === 'water') {
      this.playTone(420, 0.13, 'sine', 0.12, 680);
    } else if (resourceType === 'wood') {
      this.playTone(210, 0.09, 'triangle', 0.14, 120);
    } else {
      this.playTone(290, 0.09, 'sawtooth', 0.08, 160);
    }
  }

  playCollect() {
    this.playTone(587, 0.08, 'sine', 0.12);
    setTimeout(() => this.playTone(880, 0.12, 'sine', 0.12), 55);
  }

  playBuild() {
    this.playTone(180, 0.1, 'square', 0.11, 240);
    setTimeout(() => this.playTone(320, 0.12, 'triangle', 0.13, 440), 70);
    setTimeout(() => this.playTone(520, 0.14, 'sine', 0.12), 140);
  }

  playUpgrade() {
    const notes = [440, 554, 659, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.14, 'triangle', 0.13), idx * 65);
    });
  }

  playConsume(kind = 'water') {
    if (kind === 'water') {
      this.playTone(460, 0.12, 'sine', 0.12, 760);
    } else {
      this.playTone(340, 0.1, 'triangle', 0.12, 510);
    }
  }

  playAlarm() {
    const now = Date.now();
    if (now - this.lastAlarmAt < 2500) return;
    this.lastAlarmAt = now;
    this.playTone(720, 0.14, 'sawtooth', 0.11, 520);
    setTimeout(() => this.playTone(720, 0.14, 'sawtooth', 0.11, 520), 190);
  }

  playEruption() {
    this.playTone(95, 0.45, 'sawtooth', 0.18, 42);
    setTimeout(() => this.playTone(70, 0.5, 'triangle', 0.16, 36), 120);
  }

  playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.24, 'triangle', 0.15), i * 110);
    });
  }

  playGameOver() {
    const notes = [330, 277, 220, 165];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.28, 'sawtooth', 0.12), i * 150);
    });
  }
}

export const audio = new AudioEngine();
