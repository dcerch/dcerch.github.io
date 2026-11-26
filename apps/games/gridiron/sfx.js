// 16-Bit Gridiron: every sound is synthesised live with WebAudio. No samples.
"use strict";
const SFX = (() => {
  let ac = null, out = null, crowd = null, noiseBuf = null;
  let muted = localStorage.getItem("nav.muted") === "1";
  function init() {
    if (ac || muted) return;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
    const len = ac.sampleRate * 2; noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // crowd bed: looping band-passed noise whose level we swell on big plays
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; src.loop = true; bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.6; g.gain.value = 0.04;
    src.connect(bp); bp.connect(g); g.connect(out); src.start(); crowd = g;
  }
  const now = () => ac.currentTime;
  function tone(f, dur, type = "square", vol = 0.15, slide = 0, delay = 0) {
    if (!ac || muted) return;
    const t = now() + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.3, freq = 1200, type = "lowpass", delay = 0, q = 0.7) {
    if (!ac || muted) return;
    const t = now() + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  function swell(level = 0.25, dur = 2) {
    if (!crowd || muted) return; const t = now();
    crowd.gain.cancelScheduledValues(t); crowd.gain.setValueAtTime(crowd.gain.value, t);
    crowd.gain.linearRampToValueAtTime(level, t + 0.15); crowd.gain.linearRampToValueAtTime(0.04, t + dur);
  }
  const S = {
    init, swell,
    get muted() { return muted; },
    toggle() { muted = !muted; localStorage.setItem("nav.muted", muted ? "1" : "0"); if (muted && ac) { ac.close(); ac = null; crowd = null; } else init(); return muted; },
    blip() { tone(880, 0.06, "square", 0.08); },
    select() { tone(660, 0.05, "square", 0.08); tone(990, 0.08, "square", 0.08, 0, 0.05); },
    whistle() { tone(2600, 0.32, "sine", 0.12, 80); tone(2750, 0.32, "sine", 0.06, -60); },
    hike() { tone(180, 0.08, "square", 0.12); },
    throwS() { noise(0.18, 0.15, 2500, "bandpass", 0, 2); },
    catchS() { tone(523, 0.07, "square", 0.1); tone(784, 0.1, "square", 0.1, 0, 0.06); },
    drop() { tone(300, 0.15, "triangle", 0.12, -150); },
    hit(p = 1) { noise(0.12 + 0.1 * p, 0.35 * Math.min(1.5, p), 700); tone(110, 0.15, "sine", 0.3 * Math.min(1.4, p), -60); },
    boom(p = 1) { noise(0.6 + 0.4 * p, 0.6, 300); tone(70, 0.7, "sine", 0.5, -45); noise(0.25, 0.4, 2400, "highpass", 0.02); },
    rumble(d = 1) { noise(d, 0.35, 120); },
    crunch() { for (let i = 0; i < 4; i++) noise(0.05, 0.3, 3000 - i * 500, "bandpass", i * 0.03, 3); },
    juke() { tone(400, 0.12, "triangle", 0.12, 500); },
    stiff() { tone(150, 0.1, "square", 0.15, 200); noise(0.1, 0.3, 1500); },
    boost() { tone(220, 0.45, "sawtooth", 0.08, 900); noise(0.4, 0.12, 4000, "highpass"); },
    zap() { noise(0.4, 0.5, 5000, "highpass"); tone(1200, 0.3, "square", 0.1, -1100); },
    kick() { tone(90, 0.12, "sine", 0.4, -40); noise(0.08, 0.3, 900); },
    good() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, "square", 0.09, 0, i * 0.09)); },
    bad() { [392, 330, 262].forEach((f, i) => tone(f, 0.22, "triangle", 0.12, 0, i * 0.14)); },
    td() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, "square", 0.09, 0, i * 0.1));
      [262, 330, 392, 523].forEach((f, i) => tone(f, 0.4, "triangle", 0.12, 0, i * 0.2)); swell(0.5, 4);
    },
    pop() { noise(0.2, 0.4, 1800); tone(600, 0.15, "square", 0.08, -400); },
    fanfare() { [392, 523, 659, 784, 659, 784].forEach((f, i) => tone(f, 0.2, "square", 0.08, 0, i * 0.13)); }
  };
  return S;
})();
