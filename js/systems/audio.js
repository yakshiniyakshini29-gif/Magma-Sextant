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

  getSettings() {
    return { sfx: this.sfxEnabled, music: this.musicEnabled };
  }

  startAmbience() {
    if (!this.ctx || !this.musicEnabled || this.ambienceNodes) return;
    try {
      const now = this.ctx.currentTime;
      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.08, now + 1.5);
      master.connect(this.ctx.destination);

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(48, now);

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(72, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);

      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.18, now);
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(45, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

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

  playSequence(steps) {
    if (!this.sfxEnabled) return;
    for (const step of steps) {
      const { delay = 0, freq, duration = 0.12, type = 'sine', volume = 0.14, slideTo = null } = step;
      if (delay <= 0) {
        this.playTone(freq, duration, type, volume, slideTo);
      } else {
        setTimeout(() => {
          if (this.sfxEnabled) this.playTone(freq, duration, type, volume, slideTo);
        }, delay);
      }
    }
  }

  playClick() {
    this.playTone(540, 0.055, 'triangle', 0.1, 370);
  }

  playMine(resourceType = 'stone') {
    if (resourceType === 'crystals') {
      this.playSequence([
        { freq: 920, duration: 0.13, type: 'sine', volume: 0.13, slideTo: 1380 },
        { delay: 45, freq: 1480, duration: 0.11, type: 'triangle', volume: 0.08 }
      ]);
    } else if (resourceType === 'iron') {
      this.playSequence([
        { freq: 680, duration: 0.09, type: 'square', volume: 0.09, slideTo: 440 },
        { delay: 35, freq: 980, duration: 0.07, type: 'triangle', volume: 0.07 }
      ]);
    } else if (resourceType === 'water') {
      this.playTone(430, 0.13, 'sine', 0.12, 720);
    } else if (resourceType === 'wood') {
      this.playTone(215, 0.09, 'triangle', 0.14, 118);
    } else if (resourceType === 'food') {
      this.playTone(520, 0.08, 'sine', 0.11, 660);
    } else {
      this.playTone(285, 0.09, 'sawtooth', 0.08, 155);
    }
  }

  playCollect() {
    this.playSequence([
      { freq: 587, duration: 0.08, type: 'sine', volume: 0.12 },
      { delay: 55, freq: 880, duration: 0.13, type: 'sine', volume: 0.12 }
    ]);
  }

  playBuild() {
    this.playSequence([
      { freq: 185, duration: 0.1, type: 'square', volume: 0.11, slideTo: 245 },
      { delay: 70, freq: 330, duration: 0.12, type: 'triangle', volume: 0.13, slideTo: 450 },
      { delay: 140, freq: 540, duration: 0.15, type: 'sine', volume: 0.12 }
    ]);
  }

  playUpgrade() {
    this.playSequence([440, 554.37, 659.25, 880].map((freq, idx) => ({
      delay: idx * 65,
      freq,
      duration: 0.14,
      type: 'triangle',
      volume: 0.13
    })));
  }

  playConsume(kind = 'water') {
    if (kind === 'water') {
      this.playTone(460, 0.12, 'sine', 0.12, 780);
    } else {
      this.playTone(340, 0.11, 'triangle', 0.12, 520);
    }
  }

  playAlarm() {
    const now = Date.now();
    if (now - this.lastAlarmAt < 2500) return;
    this.lastAlarmAt = now;
    this.playSequence([
      { freq: 740, duration: 0.14, type: 'sawtooth', volume: 0.11, slideTo: 520 },
      { delay: 185, freq: 740, duration: 0.14, type: 'sawtooth', volume: 0.11, slideTo: 520 }
    ]);
  }

  playEruption() {
    this.playSequence([
      { freq: 95, duration: 0.45, type: 'sawtooth', volume: 0.18, slideTo: 42 },
      { delay: 120, freq: 70, duration: 0.5, type: 'triangle', volume: 0.16, slideTo: 36 }
    ]);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const seq = notes.map((freq, idx) => ({
      delay: idx * 105,
      freq,
      duration: 0.25,
      type: 'triangle',
      volume: 0.15
    }));
    seq.push({ delay: 420, freq: 1318.5, duration: 0.36, type: 'sine', volume: 0.14 });
    this.playSequence(seq);
  }

  playGameOver() {
    this.playSequence([330, 277.18, 220, 164.81].map((freq, idx) => ({
      delay: idx * 150,
      freq,
      duration: 0.28,
      type: 'sawtooth',
      volume: 0.12
    })));
  }
}

export const audio = new AudioEngine();
