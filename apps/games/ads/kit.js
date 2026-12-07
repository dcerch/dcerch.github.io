/* AdKit: shared frame for the "As Seen in Ads" games on dom 95.
   A 9:16 phone-shaped stage, the fake-ad attract loop (AD tag, Skip countdown, PLAY NOW),
   title menu, level select, HUD, LEVEL banners, FAIL / win screens, confetti, coins, saved
   progress and synthesised sound. Every game supplies only:
     AdKit.init({ id, title, tagline, icon, accent, accent2, background, levels, status, credit,
                  start(level), demo(ak) [async, plays the "ad" badly], stop() [optional], onPause(paused) [optional] })
   and calls AdKit.levelWon(stars, coins) or AdKit.levelLost({ title, sub, emoji }) when a level ends.
   All code and styling original. */
"use strict";
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const h = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const params = new URLSearchParams(location.search);
  const EMBED = params.get("embed") === "1";

  // ------------------------------------------------------------ sound (WebAudio, no samples)
  const SFX = (() => {
    let ac = null, out = null, noiseBuf = null, muted = localStorage.getItem("nav.muted") === "1";
    function init() {
      if (ac || muted) return;
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); out = ac.createGain(); out.gain.value = 0.45; out.connect(ac.destination);
      const len = ac.sampleRate; noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    function tone(f, dur, type = "square", vol = 0.12, slide = 0, delay = 0) {
      if (!ac || muted) return;
      const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
    }
    function noise(dur, vol = 0.25, freq = 1200, type = "lowpass", delay = 0, q = 0.7) {
      if (!ac || muted) return;
      const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    }
    return {
      init, tone, noise,
      get muted() { return muted; },
      toggle() { muted = !muted; localStorage.setItem("nav.muted", muted ? "1" : "0"); if (muted && ac) { ac.close(); ac = null; } else init(); return muted; },
      tap() { tone(660, 0.06, "triangle", 0.1); },
      click() { tone(880, 0.04, "square", 0.06); },
      pop() { tone(520, 0.09, "sine", 0.18, 500); },
      coin() { tone(988, 0.07, "square", 0.08); tone(1319, 0.16, "square", 0.08, 0, 0.07); },
      whoosh() { noise(0.35, 0.18, 900, "bandpass", 0, 1.2); },
      splash() { noise(0.5, 0.25, 700, "lowpass"); tone(300, 0.2, "sine", 0.06, -200); },
      sizzle() { noise(0.8, 0.2, 3200, "highpass"); },
      boom() { noise(0.9, 0.5, 400, "lowpass"); tone(90, 0.6, "sine", 0.3, -60); },
      hit() { noise(0.12, 0.3, 1500, "bandpass"); tone(160, 0.1, "square", 0.1, -80); },
      shoot() { noise(0.05, 0.12, 2400, "highpass"); },
      levelup() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, "square", 0.08, 0, i * 0.07)); },
      win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.12, "square", 0.09, 0, i * 0.1)); },
      fail() { [392, 370, 349, 330].forEach((f, i) => tone(f, i === 3 ? 0.7 : 0.25, "sawtooth", 0.08, i === 3 ? -60 : 0, i * 0.26)); }
    };
  })();
  ["pointerdown", "keydown"].forEach(ev => addEventListener(ev, () => SFX.init(), { once: false, passive: true }));

  // ------------------------------------------------------------ DOM frame
  document.body.insertAdjacentHTML("afterbegin", `
    <div id="ak-shell"><div id="ak-stage">
      <div id="ak-view"></div>
      <div id="ak-hud"><span class="lvl">Level 1</span><span class="coins"><i></i><b>0</b></span>
        <button data-k="restart" title="Restart level" aria-label="Restart level">↻</button>
        <button data-k="pause" title="Pause" aria-label="Pause">❚❚</button></div>
    </div></div>
    <div id="ak-bar"><span class="l"></span><span class="r"></span></div>`);
  if (EMBED) document.body.classList.add("desk");
  const stage = $("#ak-stage"), view = $("#ak-view"), hud = $("#ak-hud");
  const resizeFns = [];
  const size = { w: 360, h: 640 };
  function fit() {
    const shell = $("#ak-shell").getBoundingClientRect();
    let w = shell.width, hh = shell.height;
    // phones fill the screen; anything wider gets a 9:16 phone in the middle
    if (w / hh > 0.68) w = Math.round(hh * 9 / 16); else hh = shell.height;
    w = Math.floor(w); hh = Math.floor(hh);
    stage.style.width = w + "px"; stage.style.height = hh + "px";
    size.w = w; size.h = hh;
    resizeFns.forEach(f => f(size));
  }
  addEventListener("resize", fit);
  fit();

  // ------------------------------------------------------------ storage
  let cfg = null, KEY = "", state = { unlocked: 0, stars: [], coins: 0 };
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const coinsEl = $(".coins b", hud);
  function setCoins(n) { state.coins = Math.max(0, n); coinsEl.textContent = state.coins.toLocaleString(); save(); }

  // ------------------------------------------------------------ overlays
  const layers = new Set();
  function layer(html, dim = true) {
    const el = h(`<div class="ak-layer${dim ? " dim" : ""}">${html}</div>`); stage.appendChild(el); layers.add(el); return el;
  }
  function clearLayers() { layers.forEach(l => l.remove()); layers.clear(); stage.querySelectorAll(".ak-banner,.ak-splash,.ak-toast,.ak-hand,.ak-adtag,.ak-skip,.ak-cta,.ak-title").forEach(e => e.remove()); }
  function banner(title, sub = "") {
    const b = h(`<div class="ak-banner"><b>${title}</b>${sub ? `<span>${sub}</span>` : ""}</div>`); stage.appendChild(b); setTimeout(() => b.remove(), 1700);
  }
  function splash(html, ms = 0) { const s = h(`<div class="ak-splash">${html}</div>`); stage.appendChild(s); if (ms) setTimeout(() => s.remove(), ms); return () => s.remove(); }
  function toast(text, color = "#fff") { const t = h(`<div class="ak-toast" style="color:${color}">${text}</div>`); stage.appendChild(t); setTimeout(() => t.remove(), 1150); }
  // tutorial / demo hand. x,y are stage pixels; move() glides it, tap() pulses it
  function hand(x, y, tap = true) {
    const el = h(`<div class="ak-hand${tap ? " tap" : ""}"><svg viewBox="0 0 48 60"><defs><g id="akh">
      <rect x="4" y="30" width="10" height="19" rx="5" transform="rotate(-38 9 39)"/><rect x="9" y="26" width="34" height="31" rx="11"/>
      <rect x="22" y="21" width="9.5" height="15" rx="4.75"/><rect x="31" y="23" width="9.5" height="14" rx="4.75"/><rect x="13" y="2.5" width="10" height="36" rx="5"/></g></defs>
      <use href="#akh" fill="#1d2433" stroke="#1d2433" stroke-width="5" stroke-linejoin="round"/><use href="#akh" fill="#fff"/>
      <path d="M26 27v6M35 28v5" stroke="#c9cfdc" stroke-width="1.6" stroke-linecap="round"/></svg></div>`);
    el.style.left = x + "px"; el.style.top = y + "px"; stage.appendChild(el);
    return {
      el,
      async move(nx, ny, ms = 700) { el.classList.remove("tap"); el.animate([{ left: el.style.left, top: el.style.top }, { left: nx + "px", top: ny + "px" }], { duration: ms, easing: "ease-in-out" }); el.style.left = nx + "px"; el.style.top = ny + "px"; await wait(ms); },
      async press() { el.animate([{ transform: "scale(1)" }, { transform: "scale(.8)" }, { transform: "scale(1)" }], { duration: 260 }); await wait(260); },
      tap(on = true) { el.classList.toggle("tap", on); },
      remove() { el.remove(); }
    };
  }
  function confetti(ms = 2200) {
    const c = h(`<canvas id="ak-confetti"></canvas>`); stage.appendChild(c);
    const dpr = Math.min(2, devicePixelRatio || 1); c.width = size.w * dpr; c.height = size.h * dpr;
    const g = c.getContext("2d"); g.scale(dpr, dpr);
    const cols = ["#ffd21a", "#ff3b6b", "#3ad65a", "#5cb6ff", "#ff9f1a", "#c86bff"];
    const P = Array.from({ length: 140 }, () => ({ x: size.w * Math.random(), y: -20 - size.h * 0.5 * Math.random(), vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[(Math.random() * cols.length) | 0], s: 5 + Math.random() * 6 }));
    const t0 = performance.now();
    (function f(t) {
      g.clearRect(0, 0, size.w, size.h);
      P.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); });
      if (t - t0 < ms) requestAnimationFrame(f); else c.remove();
    })(t0);
  }

  // ------------------------------------------------------------ choose-one / fail / win
  function choose({ title = "", sub = "", options, dim = true }) {
    return new Promise(res => {
      const el = layer(`${title ? `<div class="ak-mid">${title}</div>` : ""}${sub ? `<div class="ak-sub">${sub}</div>` : ""}
        <div class="ak-choices">${options.map((o, i) => `<button data-i="${i}"><b>${o.icon}</b>${o.label || ""}</button>`).join("")}</div>`, dim);
      el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { SFX.tap(); el.remove(); layers.delete(el); res(+b.dataset.i); }));
    });
  }
  let level = 0, playing = false;
  function levelLost({ title = "FAIL!", sub = "So close… only a few people get this one.", emoji = "😭" } = {}) {
    if (!playing) return; playing = false; SFX.fail();
    const el = layer(`<div class="ak-emoji">${emoji}</div><div class="ak-big fail">${title}</div><div class="ak-sub">${sub}</div>
      <div class="ak-row"><button class="ak-btn orange pulse" data-a="retry">↻ Try again</button></div>
      <div class="ak-row"><button class="ak-btn grey" data-a="menu">Menu</button>${level < state.unlocked ? `<button class="ak-btn grey" data-a="skip">Skip ▶</button>` : ""}</div>`);
    el.addEventListener("click", e => {
      const a = e.target.closest("[data-a]"); if (!a) return; SFX.click(); clearLayers();
      if (a.dataset.a === "retry") play(level); else if (a.dataset.a === "skip") play(level + 1); else menu();
    });
  }
  function levelWon(stars = 3, coins = 50) {
    if (!playing) return; playing = false;
    state.stars[level] = Math.max(state.stars[level] || 0, stars);
    state.unlocked = Math.max(state.unlocked, Math.min(level + 1, cfg.levels - 1));
    setCoins(state.coins + coins);
    SFX.win(); confetti();
    const last = level >= cfg.levels - 1;
    const el = layer(`<div class="ak-big win">${last ? "YOU BEAT IT!" : "AWESOME!"}</div>
      <div class="ak-stars">${[0, 1, 2].map(i => `<span class="${i < stars ? "on" : ""}">★</span>`).join("")}</div>
      <div class="ak-sub">+${coins} coins${last ? "<br>Every level cleared. You're in the 1%." : ""}</div>
      <div class="ak-row"><button class="ak-btn pulse" data-a="${last ? "menu" : "next"}">${last ? "Menu" : "Next level ▶"}</button></div>
      ${last ? "" : `<div class="ak-row"><button class="ak-btn grey" data-a="menu">Menu</button></div>`}`);
    el.addEventListener("click", e => {
      const a = e.target.closest("[data-a]"); if (!a) return; SFX.click(); clearLayers();
      if (a.dataset.a === "next") play(level + 1); else menu();
    });
  }

  // ------------------------------------------------------------ flow
  let paused = false;
  function setPaused(p) {
    paused = p; cfg.onPause && cfg.onPause(p);
    if (!p) return;
    const el = layer(`<div class="ak-big">PAUSED</div>
      <div class="ak-row"><button class="ak-btn pulse" data-a="resume">▶ Resume</button></div>
      <div class="ak-row"><button class="ak-btn grey" data-a="restart">↻ Restart</button><button class="ak-btn grey" data-a="menu">Menu</button><button class="ak-btn grey" data-a="mute">${SFX.muted ? "🔇" : "🔊"}</button></div>`);
    el.addEventListener("click", e => {
      const a = e.target.closest("[data-a]"); if (!a) return; SFX.click();
      if (a.dataset.a === "mute") { SFX.toggle(); a.textContent = SFX.muted ? "🔇" : "🔊"; return; }
      el.remove(); layers.delete(el); paused = false; cfg.onPause && cfg.onPause(false);
      if (a.dataset.a === "restart") { clearLayers(); play(level); } else if (a.dataset.a === "menu") { clearLayers(); menu(); }
    });
  }
  hud.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; SFX.click();
    if (b.dataset.k === "pause" && !paused) setPaused(true);
    if (b.dataset.k === "restart" && !paused) { clearLayers(); play(level); }
  });
  addEventListener("keydown", e => {
    if (!cfg || document.body.classList.contains("ak-menu")) return;
    if ((e.key === "p" || e.key === "Escape") && playing) {
      if (!paused) setPaused(true);
      else { const r = stage.querySelector("[data-a=resume]"); r && r.click(); }
    }
    if (e.key === "r" && playing && !paused) { clearLayers(); play(level); }
  });

  function play(n) {
    n = Math.max(0, Math.min(cfg.levels - 1, n));
    cfg.stop && cfg.stop();
    clearLayers(); level = n; playing = true; paused = false;
    document.body.classList.remove("ak-menu");
    $(".lvl", hud).textContent = "Level " + (n + 1);
    banner("LEVEL " + (n + 1), cfg.levelName ? cfg.levelName(n) : "");
    cfg.start(n);
  }
  function title() {
    try { if (EMBED) parent.postMessage({ type: "win-title", title: cfg.windowTitle || cfg.name }, location.origin); } catch (e) {}
  }
  function menu() {
    cfg.stop && cfg.stop(); playing = false; clearLayers(); title();
    document.body.classList.add("ak-menu");
    cfg.menuBackdrop && cfg.menuBackdrop();
    const next = Math.min(state.unlocked, cfg.levels - 1);
    const el = h(`<div class="ak-title"><div><div class="logo">${cfg.title}</div><div class="tag">${cfg.tagline}</div></div>
      <div class="btns"><button class="ak-btn pulse" data-a="play">▶ ${state.unlocked || state.stars[0] ? "Level " + (next + 1) : "PLAY"}</button>
        <button class="ak-btn blue" data-a="levels">Levels</button>
        ${(cfg.extra || []).map((x, i) => `<button class="ak-btn orange" data-x="${i}">${x.label}</button>`).join("")}
        <button class="ak-btn grey" data-a="ad">📺 Watch the ad</button></div>
      <div class="fine">${cfg.credit}</div></div>`);
    stage.appendChild(el);
    el.addEventListener("click", e => {
      const a = e.target.closest("[data-a],[data-x]"); if (!a) return; SFX.click();
      if (a.dataset.x) { el.remove(); return cfg.extra[+a.dataset.x].fn(); }
      if (a.dataset.a === "play") play(next);
      else if (a.dataset.a === "levels") levels();
      else if (a.dataset.a === "ad") ad();
    });
  }
  function levels() {
    clearLayers();
    const el = layer(`<div class="ak-mid">Choose a level</div><div class="ak-levels">${Array.from({ length: cfg.levels }, (_, i) =>
      `<button data-l="${i}" ${i > state.unlocked ? "disabled" : ""}>${i + 1}${state.stars[i] ? `<small>${"★".repeat(state.stars[i])}</small>` : ""}</button>`).join("")}</div>
      <button class="ak-btn grey" data-a="back">Back</button>`);
    el.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; SFX.click();
      if (b.dataset.l) play(+b.dataset.l); else menu();
    });
  }
  // the bait: the game plays its own ad, badly, with Skip and PLAY NOW
  let adRun = 0;
  async function ad() {
    const run = ++adRun;
    cfg.stop && cfg.stop(); clearLayers(); playing = false;
    document.body.classList.add("ak-menu");
    stage.appendChild(h(`<div class="ak-adtag">Ad</div>`));
    const skip = h(`<button class="ak-skip" disabled>Skip in 5</button>`); stage.appendChild(skip);
    let s = 5; const iv = setInterval(() => { s--; if (s > 0) skip.textContent = "Skip in " + s; else { clearInterval(iv); skip.disabled = false; skip.textContent = "Skip ▶▶"; } }, 1000);
    const cta = () => {
      if (run !== adRun) return;
      stage.querySelectorAll(".ak-cta").forEach(e => e.remove());
      const c = h(`<div class="ak-cta"><div class="ic" style="background:linear-gradient(${cfg.accent},${cfg.accent2})">${cfg.icon}</div>
        <div class="nm">${cfg.name}<small>★★★★★ 4.9 · Free</small></div><button class="ak-btn pulse">PLAY NOW</button></div>`);
      stage.appendChild(c); $("button", c).addEventListener("click", () => { SFX.click(); finish(); });
    };
    const finish = () => { if (run !== adRun) return; adRun++; clearInterval(iv); sessionStorage.setItem(KEY + ".ad", "1"); menu(); };
    skip.addEventListener("click", finish);
    setTimeout(cta, 2500);
    try { await cfg.demo({ hand, banner, splash, toast, wait, choose, size, sfx: SFX, alive: () => run === adRun }); } catch (e) { console.warn(e); }
    if (run === adRun) { cta(); }
  }

  window.AdKit = {
    get view() { return view; }, get stage() { return stage; }, size, SFX, sfx: SFX, wait, h,
    get level() { return level; }, get playing() { return playing; }, get paused() { return paused; },
    get coins() { return state.coins; }, addCoins: n => setCoins(state.coins + n),
    onResize(f) { resizeFns.push(f); f(size); },
    banner, splash, toast, hand, confetti, choose, levelWon, levelLost, play, menu, levels, ad, clearLayers,
    hudLabel(t) { $(".lvl", hud).textContent = t; },
    init(c) {
      cfg = Object.assign({ levels: 1, accent: "#ff9f1a", accent2: "#e2560c", icon: "🎮", tagline: "", credit: "", status: "" }, c);
      cfg.name = cfg.name || cfg.title.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      KEY = "ads." + cfg.id;
      try { state = Object.assign(state, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
      setCoins(state.coins);
      document.documentElement.style.setProperty("--ak-accent", cfg.accent); document.documentElement.style.setProperty("--ak-accent2", cfg.accent2);
      $("#ak-bar .l").textContent = cfg.status; $("#ak-bar .r").innerHTML = cfg.barCredit || "";
      if (cfg.background) stage.style.background = cfg.background;
      fit();
      if (params.has("level")) return play(+params.get("level") - 1);
      if (sessionStorage.getItem(KEY + ".ad") || params.get("ad") === "0") menu(); else ad();
    }
  };
})();
