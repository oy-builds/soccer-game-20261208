// Coral Coast Cup — tiny WebAudio synth: whistle, kick thump and crowd swell.
// No audio files: every sound is generated, so the game stays fully offline.

export class SoundBox {
  constructor() {
    this.ctx = null;
    this.crowdGain = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    // Looping filtered noise as a soft crowd bed.
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0.015;
    src.connect(filter).connect(this.crowdGain).connect(this.ctx.destination);
    src.start();
  }

  blip(freq, dur, type = 'sine', vol = 0.12) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  kick(power) {
    this.blip(90 + power * 60, 0.09, 'triangle', 0.18);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      setTimeout(() => this.blip(2350, 0.16, 'square', 0.05), i * 220);
    }
  }

  crowdSwell() {
    if (!this.ctx || !this.crowdGain) return;
    const t = this.ctx.currentTime;
    this.crowdGain.gain.cancelScheduledValues(t);
    this.crowdGain.gain.setValueAtTime(this.crowdGain.gain.value, t);
    this.crowdGain.gain.linearRampToValueAtTime(0.16, t + 0.25);
    this.crowdGain.gain.exponentialRampToValueAtTime(0.015, t + 2.8);
  }
}
