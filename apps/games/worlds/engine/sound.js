// Synthesised sound for Oneshot Worlds: no audio files. Hum, steps, dice, klaxon, train, boom.
export class Sound {
  constructor() { this.on = localStorage.getItem("ow-sound") !== "off"; this.ctx = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.8 : 0; this.master.connect(c.destination);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // reactor hum: two detuned saws + band of noise
    this.hum = c.createGain(); this.hum.gain.value = 0.0; this.hum.connect(this.master);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 150; lp.connect(this.hum);
    for (const f of [55, 55.6, 82.4]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; const g = c.createGain(); g.gain.value = f > 60 ? 0.25 : 0.5; o.connect(g).connect(lp); o.start(); }
    const n = c.createBufferSource(); n.buffer = buf; n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 420; bp.Q.value = 0.7;
    const ng = c.createGain(); ng.gain.value = 0.18; n.connect(bp).connect(ng).connect(this.hum); n.start();
    this.setHum(this.humLevel ?? 0.5);
  }
  toggle() { this.on = !this.on; localStorage.setItem("ow-sound", this.on ? "on" : "off"); if (this.master) this.master.gain.value = this.on ? 0.8 : 0; }
  setHum(level) { this.humLevel = level; if (this.hum) this.hum.gain.setTargetAtTime(0.16 * level, this.ctx.currentTime, 1.2); }
  env(node, t, a, peak, dec) { node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  blip(f = 880, d = 0.06) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = "square"; o.frequency.value = f; o.connect(g).connect(this.master); this.env(g, t, 0.005, 0.06, d); o.start(t); o.stop(t + d + 0.05);
  }
  burst(t, dur, f, q, peak, type = "bandpass") {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q;
    s.connect(b).connect(g).connect(this.master); this.env(g, t, 0.004, peak, dur); s.start(t, Math.random()); s.stop(t + dur + 0.1);
    return b;
  }
  step() { if (!this.ctx) return; this.burst(this.ctx.currentTime, 0.07, 900 + Math.random() * 500, 1.2, 0.05); }
  dice() { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 7; i++) this.burst(t + i * 0.07 + Math.random() * 0.03, 0.03, 2500 + Math.random() * 1500, 4, 0.12); }
  clank() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(t, 0.25, 300, 6, 0.3); this.burst(t + 0.05, 0.4, 1200, 10, 0.12); }
  train(dur = 7) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 260;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 1.5); g.gain.setValueAtTime(0.5, t + dur - 2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(lp).connect(g).connect(this.master); s.start(t); s.stop(t + dur + 0.1);
    for (let i = 0; i < dur * 3; i++) { const k = t + i / 3 * (1 + i / (dur * 6)); if (k < t + dur - 1) this.burst(k, 0.08, 180, 2, 0.25 * (1 - i / (dur * 3))); }
    const b = this.burst(t + dur - 1.6, 1.4, 3200, 3, 0.12); b.frequency.exponentialRampToValueAtTime(1200, t + dur);
  }
  klaxon(on) {
    if (!this.ctx) return; const c = this.ctx;
    if (on && !this.kx) {
      const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = "square"; o.frequency.value = 620; lfo.type = "square"; lfo.frequency.value = 1.1; lg.gain.value = 170;
      lfo.connect(lg).connect(o.frequency); f.type = "lowpass"; f.frequency.value = 1400;
      g.gain.value = 0.0; g.gain.setTargetAtTime(0.045, c.currentTime, 0.3);
      o.connect(f).connect(g).connect(this.master); o.start(); lfo.start();
      this.kx = { o, lfo, g };
    } else if (!on && this.kx) { const k = this.kx; k.g.gain.setTargetAtTime(0, c.currentTime, 0.3); setTimeout(() => { k.o.stop(); k.lfo.stop(); }, 1500); this.kx = null; }
  }
  boom(big = 1) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    this.burst(t, 3.5 * big, 120, 0.5, 0.9, "lowpass");
    this.burst(t, 1.2, 900, 0.6, 0.35);
    const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + 2.5);
    o.connect(g).connect(this.master); this.env(g, t, 0.01, 0.8, 3); o.start(t); o.stop(t + 3.2);
  }
  whoosh() { if (!this.ctx) return; const b = this.burst(this.ctx.currentTime, 1.4, 300, 1.5, 0.2); b.frequency.exponentialRampToValueAtTime(3000, this.ctx.currentTime + 1.2); }
  zap() { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 5; i++) this.burst(t + i * 0.06, 0.05, 4000, 8, 0.1); }
}
