class SoundEngine {
  constructor() { this.ctx = null; this.enabled = true; }

  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch(e) { this.enabled = false; }
  }

  tone(freq, dur, type = 'sine', vol = 0.25) {
    if (!this.enabled || !this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.connect(g); g.connect(this.ctx.destination);
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.start(); o.stop(this.ctx.currentTime + dur);
  }

  correct() {
    this.init();
    [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.18), i * 70));
  }

  wrong() {
    this.init();
    this.tone(220, 0.25, 'sawtooth', 0.12);
    setTimeout(() => this.tone(165, 0.25, 'sawtooth', 0.08), 130);
  }

  complete() {
    this.init();
    const m = [{f:523,t:0},{f:659,t:100},{f:784,t:200},{f:1047,t:320},{f:784,t:480},{f:1047,t:580}];
    m.forEach(({f,t}) => setTimeout(() => this.tone(f, 0.22, 'sine', 0.28), t));
  }

  hint() {
    this.init();
    this.tone(880, 0.12); setTimeout(() => this.tone(880, 0.12), 180);
  }
}

const sounds = new SoundEngine();
