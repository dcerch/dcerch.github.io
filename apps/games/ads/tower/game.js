/* Power Tower: the game. Tower levels (drag Sir Bram into rooms with smaller numbers) and Numbers Dungeon levels
   (walk tile to tile, the floor crumbles behind you). Uses AdKit for the frame, TowerLevels for rules, TowerArt for drawing. */
"use strict";
(() => {
  const T = window.TowerLevels, A = window.TowerArt, AK = window.AdKit, sfx = AK.sfx;
  const params = new URLSearchParams(location.search);

  // ------------------------------------------------------------------ canvas + overlay DOM
  const cv = document.createElement("canvas"); AK.view.appendChild(cv);
  const g = cv.getContext("2d");
  const ui = AK.h(`<div class="pt-ui"><div class="pt-info"><span class="pt-pill pt-goal"></span><span class="pt-pill pt-inv"></span></div><div class="pt-tip"></div></div>`);
  AK.view.appendChild(ui);
  const goalEl = ui.querySelector(".pt-goal"), invEl = ui.querySelector(".pt-inv"), tipEl = ui.querySelector(".pt-tip");
  let W = 360, H = 640, DPR = 1, S = null, raf = 0, last = 0;
  AK.onResize(sz => {
    W = sz.w; H = sz.h; DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    if (S) layout(S);
  });

  // ------------------------------------------------------------------ constants
  const RW = 100, WALL = 9, SLAB = 9, BASE = 22, ROOF = 80, TW = RW + 2 * WALL;
  let RH = 96, GAP = 30, MARGIN = 12; // per-level layout (only one scene exists at a time)
  const HERO_S = 0.88, MON_S = 0.86;
  const GREEN = "#2fc24a", RED = "#ff3b3b", BLUE = "#2f7bff", GOLD = "#ffaa12", PURPLE = "#9a46d8";
  const ez = { io: k => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, out: k => 1 - (1 - k) ** 3, lin: k => k, back: k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 };
  const fmt = n => String(n);
  const CHAPTERS = ["Castle", "Ice Keep", "Volcano Fortress", "Shadow Spire"];
  const DEMO_LEVEL = { hero: 10, towers: ["H", "8 25 5 +4", "B40"] };

  // ------------------------------------------------------------------ scene + game clock (frozen while paused)
  class Scene {
    constructor(L, opts) {
      Object.assign(this, { L, time: 0, timers: [], tweens: [], parts: [], floats: [], shake: 0, speed: 1, busy: false, over: false,
        drag: null, hover: -1, pop: 0, red: 0, input: true, demo: false, level: -1, chapter: 0, touched: false }, opts);
      this.pal = A.PALETTES[this.chapter];
      this.st = L.type === "tower" ? T.initState(L) : T.dInit(L);
      this.shown = this.st.power;
      this.vis = (L.type === "tower" ? L.rooms : L.cells).map(() => ({ gone: false, flash: 0, pose: "idle", spikes: 0.3, open: false, lock: 0, key: true, shield: true, fall: 0 }));
      this.hero = { x: 0, y: 0, dir: 1, pose: "idle", flash: 0 };
    }
    sleep(ms) { return new Promise(r => this.timers.push({ at: this.time + ms, r })); }
    tween(ms, fn, ease = ez.io) { return new Promise(r => this.tweens.push({ t0: this.time, ms, fn, ease, r })); }
    step(dt) {
      this.time += dt * this.speed;
      this.timers = this.timers.filter(t => { if (this.time >= t.at) { t.r(); return false; } return true; });
      this.tweens = this.tweens.filter(tw => { const k = Math.min(1, (this.time - tw.t0) / tw.ms); tw.fn(tw.ease(k)); if (k >= 1) { tw.r(); return false; } return true; });
      const s = dt / 1000;
      this.parts = this.parts.filter(p => { p.life -= s; p.x += p.vx * s; p.y += p.vy * s; p.vy += (p.g || 0) * s; p.vx *= p.drag || 1; p.rot = (p.rot || 0) + (p.vr || 0) * s; return p.life > 0; });
      this.shake = Math.max(0, this.shake - dt * 0.03); this.pop = Math.max(0, this.pop - dt * 0.004); this.red = Math.max(0, this.red - dt * 0.002);
      this.hero.flash = Math.max(0, this.hero.flash - dt * 0.004);
    }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(50, now - (last || now)); last = now;
    if (!S) return;
    if (!AK.paused || S.demo) S.step(dt);
    draw(S);
  }
  function run() { cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame); }
  function halt() { cancelAnimationFrame(raf); raf = 0; S = null; }

  // ------------------------------------------------------------------ layout
  function topPad() { return W * 0.26; }
  function layout(sc) {
    const L = sc.L, bottom = sc.backdrop ? H * 0.15 : Math.max(30, H * 0.075), top = sc.demo || sc.backdrop ? W * 0.2 : topPad();
    if (L.type === "tower") {
      const nT = L.towers.length, maxF = Math.max(...L.towers.map(t => t.length));
      GAP = nT >= 4 ? 14 : nT === 3 ? 22 : 30; MARGIN = nT >= 4 ? 4 : 10;
      const worldW = nT * TW + (nT - 1) * GAP + MARGIN * 2, avail = H - top - bottom, fixedH = SLAB + ROOF + BASE;
      const kw = Math.min(W / worldW, 1.5);
      // tall phones: stretch the rooms a little (bigger tap targets) instead of leaving empty sky
      RH = Math.max(96, Math.min(124, (avail / kw - fixedH) / maxF));
      const worldH = maxF * RH + fixedH, k = Math.min(kw, avail / worldH);
      sc.k = k; sc.ox = (W - worldW * k) / 2; sc.oy = H - bottom; sc.horizon = H - bottom;
      sc.rects = L.rooms.map(r => {
        const x = MARGIN + r.t * (TW + GAP) + WALL, floor = -BASE - r.f * RH - SLAB;
        return { x, y: floor - (RH - SLAB), w: RW, h: RH - SLAB, floor };
      });
      sc.towerX = L.towers.map((_, t) => MARGIN + t * (TW + GAP));
    } else {
      const avH = H - top - bottom, ts = Math.min((W * 0.94) / L.cols, avH / (L.rows + 0.25), 104);
      sc.k = ts / 100; sc.ox = (W - L.cols * ts) / 2; sc.oy = top + (avH - L.rows * ts) / 2 + ts * 0.1;
      sc.horizon = H;
    }
    if (!sc.placed) { placeHero(sc, sc.st.at); sc.placed = true; }
  }
  const toScreen = (sc, x, y) => ({ x: sc.ox + x * sc.k, y: sc.oy + y * sc.k });
  const toWorld = (sc, x, y) => ({ x: (x - sc.ox) / sc.k, y: (y - sc.oy) / sc.k });
  function spot(sc, i, role) { // where the hero / content stands in room or tile i
    if (sc.L.type === "tower") {
      const R = sc.rects[i], r = sc.L.rooms[i];
      const fx = role === "hero" ? 0.5 : role === "heroVs" ? 0.24 : role === "heroItem" ? 0.22 : r.e ? 0.64 : 0.6;
      return { x: R.x + RW * fx, y: R.floor };
    }
    const c = sc.L.cells[i], fx = role === "hero" ? 0.5 : role === "heroVs" ? 0.3 : role === "heroItem" ? 0.5 : role === "content" && (c.k === "enemy" || c.k === "boss") ? 0.62 : 0.5;
    return { x: c.x * 100 + 100 * fx, y: c.y * 100 + 88 };
  }
  function placeHero(sc, i) { const p = spot(sc, i, "hero"); sc.hero.x = p.x; sc.hero.y = p.y; }
  function roomAt(sc, px, py) {
    const w = toWorld(sc, px, py);
    if (sc.L.type === "tower") {
      for (let i = 0; i < sc.rects.length; i++) { const R = sc.rects[i]; if (w.x >= R.x - WALL && w.x <= R.x + R.w + WALL && w.y >= R.y - 4 && w.y <= R.floor + SLAB) return i; }
      return -1;
    }
    const cx = Math.floor(w.x / 100), cy = Math.floor(w.y / 100);
    if (cx < 0 || cy < 0 || cx >= sc.L.cols || cy >= sc.L.rows) return -1;
    return cy * sc.L.cols + cx;
  }

  // ------------------------------------------------------------------ particles & floaters
  function burst(sc, x, y, n, kind, opt = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (opt.speed || 120) * (0.4 + Math.random() * 0.8);
      sc.parts.push(Object.assign({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 0), life: (opt.life || 0.6) * (0.6 + Math.random() * 0.6),
        max: opt.life || 0.6, size: (opt.size || 4) * (0.6 + Math.random() * 0.8), kind, color: opt.colors ? opt.colors[i % opt.colors.length] : "#fff",
        g: opt.g || 0, drag: opt.drag || 1, vr: (Math.random() - 0.5) * 8 }, {}));
    }
  }
  function floatText(sc, text, x, y, color, opt = {}) {
    const f = { text, x, y, color, t0: sc.time, ms: opt.ms || 900, to: opt.to, size: opt.size || 1 };
    sc.floats.push(f); return f;
  }
  async function countTo(sc, from, to, ms = 420) {
    let lastTick = -1;
    await sc.tween(ms, k => {
      sc.shown = Math.round(from + (to - from) * k);
      const tick = Math.floor(k * 7); if (tick !== lastTick) { lastTick = tick; sfx.tone(to >= from ? 520 + k * 700 : 700 - k * 400, 0.04, "square", 0.035); }
    }, ez.out);
    sc.shown = to; sc.pop = 1;
  }

  // ------------------------------------------------------------------ drawing
  function draw(sc) {
    const t = sc.time / 1000;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (sc.L.type === "tower") drawTowerScene(sc, t); else drawDungeonScene(sc, t);
    // screen fx
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (sc.pal.snow) A.snowfall(g, W, H, t);
    if (sc.red > 0) { g.fillStyle = `rgba(255,30,30,${sc.red * 0.35})`; g.fillRect(0, 0, W, H); }
  }
  function worldTransform(sc) {
    const sx = sc.shake ? (Math.random() - 0.5) * sc.shake : 0, sy = sc.shake ? (Math.random() - 0.5) * sc.shake : 0;
    g.setTransform(DPR * sc.k, 0, 0, DPR * sc.k, DPR * (sc.ox + sx), DPR * (sc.oy + sy));
  }
  function padlock(x, y, s, a = 1) {
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= a;
    g.beginPath(); g.arc(0, -9, 7, Math.PI, 0); g.strokeStyle = A.INK; g.lineWidth = 6; g.stroke(); g.strokeStyle = "#cfd8e6"; g.lineWidth = 3; g.stroke();
    A.rr(g, -11, -9, 22, 18, 4); A.fs(g, "#ffd23a", 2.6); g.fillStyle = A.INK; A.circle(g, 0, -2, 2.6); g.fill(); g.fillRect(-1.2, -1, 2.4, 6);
    g.restore();
  }
  function contentLabel(sc, i) {
    if (sc.L.type === "tower") {
      const r = sc.L.rooms[i];
      if (r.e) return { text: fmt(r.e), color: r.e < sc.shown ? GREEN : RED };
      if (r.add) return { text: "+" + r.add, color: GOLD };
      if (r.mul > 1) return { text: "×" + r.mul, color: GOLD };
      if (r.sub) return { text: "−" + r.sub, color: PURPLE };
      if (r.div > 1) return { text: "÷" + r.div, color: PURPLE };
      return null;
    }
    const c = sc.L.cells[i];
    if (c.k === "enemy" || c.k === "boss") return { text: fmt(c.v), color: c.v < sc.shown ? GREEN : RED };
    if (c.k === "add") return { text: "+" + c.v, color: GOLD };
    if (c.k === "mul") return { text: "×" + c.v, color: GOLD };
    if (c.k === "sub") return { text: "−" + c.v, color: PURPLE };
    if (c.k === "div") return { text: "÷" + c.v, color: PURPLE };
    return null;
  }
  function drawContent(sc, i, x, y, s, t, kind) {
    // kind: { e, boss, add, mul, sub, div, goal, key, shield } normalised from room or tile
    const v = sc.vis[i];
    if (kind.e) {
      if (!v.gone) A.enemy(g, A.enemyKind(kind.e), x, y, s * (kind.boss ? 1.08 : 1), -1, { t, seed: i, pose: v.pose, flash: v.flash, boss: kind.boss });
      return;
    }
    if (v.gone) return;
    if (kind.goal === "P") A.princess(g, x, y, s * 1.05, t, v.open);
    else if (kind.goal === "C") A.chest(g, x, y, s * 1.15, t, v.open, false);
    else if (kind.add) A.potion(g, x, y, s * 1.05, t);
    else if (kind.mul > 1) A.bigSword(g, x, y, s * 1.05, t);
    else if (kind.sub) A.spikes(g, x, y, s * 1.05, t, v.spikes);
    else if (kind.div > 1) A.chest(g, x, y, s * 1.05, t, v.open, true);
    else if (kind.key) A.key(g, x, y - 6, s * 1.1, t);
    else if (kind.shield) A.shieldItem(g, x, y, s * 1.1, t);
  }
  function kindOfTile(c) {
    return { e: c.k === "enemy" || c.k === "boss" ? c.v : 0, boss: c.k === "boss", add: c.k === "add" ? c.v : 0, mul: c.k === "mul" ? c.v : 1, sub: c.k === "sub" ? c.v : 0, div: c.k === "div" ? c.v : 1 };
  }
  function drawHeroActor(sc, t, s) {
    const h = sc.hero;
    let x = h.x, y = h.y;
    if (sc.drag) { const w = toWorld(sc, sc.drag.x, sc.drag.y + 26 * Math.max(1, sc.k)); x = w.x; y = w.y; }
    A.hero(g, x, y, s * (sc.drag ? 1.08 : 1), h.dir, { t, pose: sc.drag ? "walk" : h.pose, shield: sc.st.shield > 0, flash: h.flash });
    if (h.pose === "ko") { // dizzy stars
      for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; drawStar(x + Math.cos(a) * 16 * s - h.dir * 26 * s, y - 14 * s + Math.sin(a) * 5 * s, 5 * s, "#ffe14a"); }
    }
    return { x, y };
  }
  function drawStar(x, y, r, col) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); A.fs(g, col, 1.4);
  }
  function drawHeroBadge(sc, pos, s, minY) {
    if (sc.hero.pose === "ko") return;
    let y = pos.y - 74 * s; if (minY !== undefined && !sc.drag) y = Math.max(minY, y);
    A.badge(g, pos.x, y, fmt(sc.shown), BLUE, 0.9, sc.pop);
  }
  function drawParts(sc) {
    for (const p of sc.parts) {
      const a = Math.max(0, p.life / p.max);
      g.globalAlpha = Math.min(1, a * 1.5);
      if (p.kind === "spark") { g.strokeStyle = p.color; g.lineWidth = 2.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); g.stroke(); }
      else if (p.kind === "smoke") { A.circle(g, p.x, p.y, p.size * (2 - a)); g.fillStyle = p.color; g.fill(); }
      else if (p.kind === "star") drawStar(p.x, p.y, p.size, p.color);
      else if (p.kind === "heart") { g.save(); g.translate(p.x, p.y); g.scale(p.size / 10, p.size / 10); g.beginPath(); g.moveTo(0, 4); g.bezierCurveTo(-10, -4, -5, -12, 0, -6); g.bezierCurveTo(5, -12, 10, -4, 0, 4); A.fs(g, p.color, 1.5); g.restore(); }
      else if (p.kind === "debris") { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.color; g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7); g.strokeStyle = A.INK; g.lineWidth = 1; g.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7); g.restore(); }
      else if (p.kind === "ring") { g.strokeStyle = p.color; g.lineWidth = 4 * a; A.circle(g, p.x, p.y, p.size * (1 + (1 - a) * 4)); g.stroke(); }
      else { A.circle(g, p.x, p.y, p.size * a); g.fillStyle = p.color; g.fill(); }
    }
    g.globalAlpha = 1;
    for (const f of sc.floats) {
      const k = Math.min(1, (sc.time - f.t0) / f.ms);
      if (k >= 1) continue;
      let x = f.x, y = f.y, sc2 = f.size;
      if (f.to) { const e = ez.io(k); x = f.x + (f.to.x - f.x) * e; y = f.y + (f.to.y - f.y) * e - Math.sin(k * Math.PI) * 40; sc2 *= 1 - k * 0.3; }
      else { y = f.y - k * 40; g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; sc2 *= k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1.1 - Math.min(0.1, (k - 0.15)); }
      g.save(); g.translate(x, y); g.scale(sc2, sc2);
      g.font = `900 24px ${A.FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      g.lineWidth = 6; g.strokeStyle = A.INK; g.strokeText(f.text, 0, 0); g.fillStyle = f.color; g.fillText(f.text, 0, 0);
      g.restore(); g.globalAlpha = 1;
    }
    sc.floats = sc.floats.filter(f => sc.time - f.t0 < f.ms);
  }

  // ---------------------------------------------- tower scene
  function drawTowerScene(sc, t) {
    const L = sc.L, pal = sc.pal;
    A.drawSky(g, W, H, pal, t, sc.horizon);
    A.drawHills(g, W, sc.horizon, pal, t);
    A.drawGround(g, W, H, sc.horizon, pal, t);
    worldTransform(sc);
    const brick = A.bricks(g, pal, false), inner = A.bricks(g, pal, true);
    // towers
    L.towers.forEach((ids, ti) => {
      const x0 = sc.towerX[ti], F = ids.length, top = -BASE - F * RH - SLAB;
      // foundation
      A.rr(g, x0 - 6, -BASE - 2, TW + 12, BASE + 6, 4); A.fs(g, pal.stone2, 3);
      // body
      g.beginPath(); g.rect(x0, top, TW, -BASE - top); g.fillStyle = brick; g.fill(); g.lineWidth = 3.5; g.strokeStyle = A.INK; g.stroke();
      const boss = ids.some(i => L.rooms[i].boss);
      // top: battlements or roof
      if (boss || ti === L.towers.length - 1 && ti > 0) {
        g.beginPath(); g.moveTo(x0 - 10, top + 2); g.lineTo(x0 + TW / 2, top - ROOF * 0.92); g.lineTo(x0 + TW + 10, top + 2); g.closePath(); A.fs(g, pal.roof, 3.5);
        g.save(); g.clip(); g.strokeStyle = pal.roof2; g.lineWidth = 3;
        for (let r = 1; r < 6; r++) { g.beginPath(); g.moveTo(x0 - 20, top - r * 14); g.lineTo(x0 + TW + 20, top - r * 14); g.stroke(); }
        g.restore();
        g.beginPath(); g.moveTo(x0 + TW / 2, top - ROOF * 0.92); g.lineTo(x0 + TW + 10, top + 2); g.lineTo(x0 + TW / 2 + 12, top + 2); g.closePath(); g.fillStyle = "rgba(0,0,0,.15)"; g.fill();
        A.flag(g, x0 + TW / 2, top - ROOF * 0.92, pal.flag, t, ti);
      } else {
        for (let b = 0; b < 5; b++) { const bx = x0 - 5 + b * (TW + 10 - 16) / 4; A.rr(g, bx, top - 16, 16, 18, 2); g.fillStyle = brick; g.fill(); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke(); }
        g.fillStyle = brick; g.fillRect(x0 - 5, top - 3, TW + 10, 8); g.strokeStyle = A.INK; g.lineWidth = 3; g.strokeRect(x0 - 5, top - 3, TW + 10, 8);
        A.flag(g, x0 + TW - 14, top - 16, ti === 0 ? "#2f7bff" : pal.flag, t, ti);
        if (ti === 0) A.banner(g, x0 + 18, top + 8, 22, 34, "#2f7bff", t, 1);
      }
      // rooms
      ids.forEach(i => {
        const R = sc.rects[i];
        g.fillStyle = inner; g.fillRect(R.x, R.y, R.w, R.h);
        const sh = g.createLinearGradient(0, R.y, 0, R.y + R.h); sh.addColorStop(0, "rgba(0,0,0,.45)"); sh.addColorStop(0.35, "rgba(0,0,0,.08)"); sh.addColorStop(1, "rgba(0,0,0,.2)");
        g.fillStyle = sh; g.fillRect(R.x, R.y, R.w, R.h);
        A.torch(g, R.x + (L.rooms[i].f % 2 ? 12 : RW - 12), R.y + 32, t, pal, i);
        // floor slab
        g.fillStyle = pal.floor; g.fillRect(x0, R.floor, TW, SLAB);
        g.fillStyle = pal.floor2; for (let p = 0; p < TW; p += 22) g.fillRect(x0 + p, R.floor + 1, 1.5, SLAB - 2);
        g.strokeStyle = A.INK; g.lineWidth = 2.5; g.strokeRect(x0, R.floor, TW, SLAB);
        g.strokeRect(R.x, R.y, R.w, R.h);
      });
      if (sc.dim && sc.dim[ti] > 0) { g.fillStyle = `rgba(10,8,25,${0.5 * sc.dim[ti]})`; g.fillRect(x0, top, TW, -BASE - top); }
    });
    // drawbridges
    for (let ti = 1; ti < L.towers.length; ti++) {
      const p = sc.bridge[ti], px = sc.towerX[ti], py = -BASE - SLAB, a = -Math.PI / 2 - p * Math.PI / 2, len = GAP + 8;
      g.save(); g.translate(px, py); g.rotate(a);
      A.rr(g, 0, -7, len, 9, 2); A.fs(g, "#9a6a3a", 2.4); g.fillStyle = "#6b4426"; for (let q = 6; q < len; q += 8) g.fillRect(q, -6, 1.5, 7);
      g.restore();
      g.strokeStyle = "#4a4458"; g.lineWidth = 2; g.setLineDash([3, 2]);
      g.beginPath(); g.moveTo(px, py - 44); g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); g.stroke(); g.setLineDash([]);
    }
    // enterable rooms pulse (only when it's the player's move)
    const idle = !sc.busy && !sc.over && sc.input;
    if (idle) {
      L.rooms.forEach((r, i) => {
        if (T.blocked(L, sc.st, i)) return;
        const R = sc.rects[i], a = 0.35 + 0.25 * Math.sin(t * 5);
        g.strokeStyle = sc.hover === i ? "#ffe14a" : `rgba(255,255,255,${a})`; g.lineWidth = sc.hover === i ? 5 : 3;
        A.rr(g, R.x + 3, R.y + 3, R.w - 6, R.h - 6, 6); g.stroke();
      });
    }
    // contents
    L.rooms.forEach((r, i) => {
      const R = sc.rects[i], p = spot(sc, i, "content"), v = sc.vis[i];
      drawContent(sc, i, p.x, p.y, MON_S, t, r);
      if (r.key && (r.e || r.div > 1 || r.sub || r.add || r.mul > 1) && v.key) A.key(g, R.x + RW - 15, R.y + 34, 0.6, t);
      if (r.shield && (r.e || r.div > 1 || r.sub || r.key) && v.shield) A.shieldItem(g, R.x + 14, R.y + 30, 0.55, t);
      if (r.goal) A.cage(g, R.x + 4, R.y + 2, R.w - 8, R.h - 4, sc.cage * R.h);
      if (r.lock && v.lock < 1) {
        g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
        A.cage(g, R.x + 4, R.y + 2, R.w - 8, R.h - 4, v.lock * R.h); g.restore();
        padlock(R.x + RW / 2, R.y + R.h * 0.55 - v.lock * 30, 1.05, 1 - v.lock);
      }
    });
    // hero
    const hp = drawHeroActor(sc, t, HERO_S);
    // badges (content then hero, always on top)
    L.rooms.forEach((r, i) => {
      if (sc.vis[i].gone || sc.vis[i].used) return;
      const lab = contentLabel(sc, i); if (!lab) return;
      const R = sc.rects[i], p = spot(sc, i, "content");
      const y = r.e ? Math.max(R.y + 14, p.y - A.enemyHeight(A.enemyKind(r.e), r.boss) * MON_S - 14) : R.y + 15;
      A.badge(g, Math.min(R.x + R.w - 18, Math.max(R.x + 18, p.x)), y, lab.text, lab.color, 0.86 * (sc.vis[i].bp ? 1 + sc.vis[i].bp * 0.3 : 1));
    });
    const hr = sc.rects[sc.st.at];
    drawHeroBadge(sc, hp, HERO_S, sc.hero.pose !== "jump" && hr && Math.abs(sc.hero.y - hr.floor) < 2 ? hr.y + 13 : undefined);
    drawParts(sc);
  }

  // ---------------------------------------------- dungeon scene
  function drawDungeonScene(sc, t) {
    const D = sc.L, pal = sc.pal;
    g.fillStyle = A.bricks(g, pal, true); g.save(); g.scale(0.9, 0.9); g.fillRect(0, 0, W / 0.9, H / 0.9); g.restore();
    const vg = g.createRadialGradient(W / 2, H * 0.55, W * 0.2, W / 2, H * 0.55, H * 0.75); vg.addColorStop(0, "rgba(0,0,0,.05)"); vg.addColorStop(1, "rgba(0,0,0,.75)");
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // side torches
    g.save(); g.scale(Math.max(1, W / 360), Math.max(1, W / 360));
    const ts = W / Math.max(1, W / 360);
    [0.24, 0.55, 0.85].forEach((fy, j) => { A.torch(g, 14, H / Math.max(1, W / 360) * fy, t, pal, j); A.torch(g, ts - 14, H / Math.max(1, W / 360) * fy, t, pal, j + 5); });
    g.restore();
    worldTransform(sc);
    // pit under the board
    A.rr(g, -10, -10, D.cols * 100 + 20, D.rows * 100 + 26, 18); g.fillStyle = "rgba(0,0,0,.55)"; g.fill();
    const opts = !sc.busy && !sc.over && sc.input ? T.dOptions(D, sc.st) : [];
    D.cells.forEach((c, i) => {
      const x = c.x * 100, y = c.y * 100, v = sc.vis[i];
      if (c.k === "hole") { drawPit(x, y); return; }
      if (v.fall >= 1) { drawPit(x, y); return; }
      if (v.fall > 0) {
        drawPit(x, y);
        g.save(); g.globalAlpha = 1 - v.fall; g.translate(x + 50, y + 50 + v.fall * 40); g.scale(1 - v.fall * 0.5, 1 - v.fall * 0.5); g.rotate(v.fall * 0.4 * (i % 2 ? 1 : -1));
        A.tile(g, -50, -50, 100, pal, c.k, false, t); g.restore(); return;
      }
      A.tile(g, x, y, 100, pal, c.k, opts.includes(i) || sc.hover === i && opts.includes(i), t);
      if (c.k === "start" && !v.gone) { g.fillStyle = "rgba(255,255,255,.3)"; g.font = `900 16px ${A.FONT}`; g.textAlign = "center"; g.fillText("START", x + 50, y + 92); }
    });
    // boss tile skull mark + exit arrow
    D.cells.forEach((c, i) => {
      const v = sc.vis[i]; if (c.k === "hole" || v.fall >= 1 || v.fall > 0) return;
      const k = kindOfTile(c), p = spot(sc, i, "content");
      drawContent(sc, i, p.x, p.y, c.k === "boss" ? 0.66 : 0.6, t, k);
    });
    const hp = drawHeroActor(sc, t, 0.6);
    D.cells.forEach((c, i) => {
      const v = sc.vis[i]; if (v.gone || v.used || v.fall > 0) return;
      const lab = contentLabel(sc, i); if (!lab) return;
      A.badge(g, c.x * 100 + 50, c.y * 100 + 17, lab.text, lab.color, 0.9 * (v.bp ? 1 + v.bp * 0.3 : 1));
    });
    drawHeroBadge(sc, hp, 0.6, undefined);
    drawParts(sc);
  }
  function drawPit(x, y) {
    A.rr(g, x + 4, y + 4, 92, 92, 14); g.fillStyle = "#07050c"; g.fill();
    const gr = g.createLinearGradient(0, y + 4, 0, y + 40); gr.addColorStop(0, "rgba(255,255,255,.08)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fill();
  }

  // ------------------------------------------------------------------ actions
  async function jump(sc, x1, y1, ms) {
    const h = sc.hero, x0 = h.x, y0 = h.y, d = Math.hypot(x1 - x0, y1 - y0);
    if (d < 2) return;
    ms = ms || Math.min(620, 260 + d * 0.9);
    h.dir = x1 >= x0 - 4 ? 1 : -1; h.pose = "jump"; sfx.whoosh();
    const arc = 30 + Math.min(60, d * 0.15);
    await sc.tween(ms, k => { h.x = x0 + (x1 - x0) * k; h.y = y0 + (y1 - y0) * ez.io(k) - Math.sin(k * Math.PI) * arc; }, ez.lin);
    h.x = x1; h.y = y1; h.pose = "idle"; h.dir = 1;
    burst(sc, x1, y1, 6, "smoke", { speed: 40, life: 0.4, size: 4, colors: ["rgba(255,255,255,.6)"] });
    sfx.tap();
  }
  async function clash(sc, v, ex, ey, n, heroHurts) {
    const h = sc.hero, bx = h.x;
    for (let c = 0; c < n; c++) {
      h.pose = "lunge"; v.pose = "attack";
      await sc.tween(95, k => { h.x = bx + 11 * k; });
      const mx = (bx + ex) / 2 + 6, my = ey - 30;
      burst(sc, mx, my, 10, "spark", { speed: 260, life: 0.3, colors: ["#fff", "#ffe14a", "#ffb02a"] });
      burst(sc, mx, my, 1, "ring", { speed: 0, life: 0.25, size: 6, colors: ["#fff"] });
      sfx.hit(); sc.shake = 6;
      if (heroHurts && c === n - 1) h.flash = 1; else { v.flash = 0.9; v.pose = "hit"; }
      await sc.tween(150, k => { h.x = bx + 11 * (1 - k); v.flash = Math.max(0, 0.9 * (1 - k)); });
      h.pose = "idle"; v.pose = "idle";
      await sc.sleep(70);
    }
  }
  async function poof(sc, v, x, y) {
    burst(sc, x, y - 26, 14, "smoke", { speed: 70, life: 0.6, size: 7, colors: ["rgba(255,255,255,.9)", "rgba(220,220,235,.9)"], up: 30 });
    burst(sc, x, y - 26, 6, "star", { speed: 160, life: 0.6, size: 5, colors: ["#ffe14a"] });
    sfx.pop(); v.gone = true;
    await sc.sleep(140);
  }
  function heroBadgePos(sc, s) { return { x: sc.hero.x, y: sc.hero.y - 74 * s }; }
  // apply one rule event visually (shared by towers and dungeon)
  async function playEvent(sc, e, i, ctx) {
    const v = sc.vis[i], h = sc.hero, s = ctx.s;
    switch (e.k) {
      case "unlock":
        sfx.click(); sfx.tone(880, 0.12, "triangle", 0.1, 400, 0.05);
        await sc.tween(320, k => { v.lock = k; }, ez.out); break;
      case "fight": {
        await clash(sc, v, ctx.ex, ctx.ey, ctx.boss ? 3 : 2 + (e.v > 50 ? 1 : 0), false);
        await poof(sc, v, ctx.ex, ctx.ey);
        floatText(sc, "+" + fmt(e.v), ctx.ex, ctx.badgeY, "#7dff8a", { to: heroBadgePos(sc, s), ms: 430 });
        await sc.sleep(400);
        await countTo(sc, e.from, e.to); break;
      }
      case "lose": {
        await clash(sc, v, ctx.ex, ctx.ey, 2, true);
        v.pose = "attack"; v.bp = 1;
        await sc.sleep(120);
        sfx.boom(); sc.shake = 16; sc.red = 1; h.pose = "hurt"; h.flash = 1;
        burst(sc, h.x + 8, h.y - 30, 16, "spark", { speed: 300, life: 0.4, colors: ["#fff", "#ff5a3a", "#ffe14a"] });
        const x0 = h.x, y0 = h.y;
        await sc.tween(460, k => { h.x = x0 + ((ctx.koX || x0) - x0) * k; h.y = y0 - Math.sin(k * Math.PI) * 30; }, ez.lin);
        h.y = y0; h.pose = "ko"; v.pose = "idle"; sfx.tone(220, 0.4, "triangle", 0.12, -150);
        break;
      }
      case "add": case "mul": {
        const up = e.k === "add"; v.used = true;
        await sc.tween(360, k => { v.liftK = k; }, ez.io);
        v.gone = true;
        burst(sc, h.x, h.y - 30, 14, up ? "dot" : "star", { speed: 120, life: 0.6, size: up ? 4 : 5, colors: up ? ["#7dff8a", "#bfffc8", "#3ad65a"] : ["#ffe14a", "#fff3a0"], up: 40 });
        burst(sc, h.x, h.y - 30, 1, "ring", { speed: 0, life: 0.4, size: 12, colors: [up ? "#7dff8a" : "#ffe14a"] });
        if (up) { [523, 659, 784].forEach((f, j) => sfx.tone(f, 0.1, "triangle", 0.1, 0, j * 0.06)); } else sfx.levelup();
        floatText(sc, up ? "+" + e.v : "×" + e.v, h.x, h.y - 96 * s, up ? "#7dff8a" : "#ffe14a", { ms: 900, size: up ? 1 : 1.3 });
        await countTo(sc, e.from, e.to, up ? 380 : 520); break;
      }
      case "sub": {
        sfx.noise(0.15, 0.3, 2600, "highpass"); sfx.hit(); v.used = true;
        await sc.tween(120, k => { v.spikes = 0.3 + 0.7 * k; }, ez.out);
        h.flash = 1; sc.shake = 8; h.pose = "hurt"; sc.red = 0.6;
        floatText(sc, "−" + e.v, h.x, h.y - 96 * s, "#ff6a6a", { ms: 900 });
        await countTo(sc, e.from, e.to, 380);
        h.pose = "idle"; await sc.tween(200, k => { v.spikes = 1 - 0.7 * k; });
        if (e.to <= 0) { h.pose = "ko"; sfx.boom(); }
        break;
      }
      case "div": {
        v.open = true; v.used = true; sfx.sizzle();
        burst(sc, ctx.ex, ctx.ey - 20, 18, "smoke", { speed: 60, life: 0.9, size: 7, colors: ["rgba(160,80,240,.8)", "rgba(90,40,160,.8)"], up: 50 });
        await sc.sleep(250);
        h.flash = 1; h.pose = "hurt";
        floatText(sc, "÷" + e.v, h.x, h.y - 96 * s, "#d08aff", { ms: 900, size: 1.2 });
        await countTo(sc, e.from, e.to, 420);
        h.pose = "idle"; v.gone = true;
        if (e.to <= 0) { h.pose = "ko"; sfx.boom(); }
        break;
      }
      case "blocked": {
        if (e.what === "sub") await sc.tween(120, k => { v.spikes = 0.3 + 0.7 * k; }, ez.out); else { v.open = true; sfx.sizzle(); }
        sfx.tone(1200, 0.12, "square", 0.08); sfx.tone(1600, 0.2, "triangle", 0.08, 0, 0.08);
        burst(sc, h.x, h.y - 30, 1, "ring", { speed: 0, life: 0.45, size: 14, colors: ["#5cb6ff"] });
        floatText(sc, "BLOCKED!", h.x, h.y - 96 * s, "#5cb6ff", { ms: 1000, size: 0.8 });
        updateInv(sc, -1);
        await sc.sleep(450);
        if (e.what === "sub") await sc.tween(200, k => { v.spikes = 1 - 0.7 * k; });
        v.gone = true;
        break;
      }
      case "key": v.key = false; if (!sc.L.rooms[i].e && !sc.L.rooms[i].div) v.gone = true;
        sfx.coin(); floatText(sc, "🔑", ctx.ex, ctx.ey - 30, "#ffe14a", { ms: 800 }); updateInv(sc); await sc.sleep(250); break;
      case "shield": v.shield = false; if (!sc.L.rooms[i].e && !sc.L.rooms[i].div && !sc.L.rooms[i].key) v.gone = true;
        sfx.coin(); floatText(sc, "🛡️", ctx.ex, ctx.ey - 30, "#5cb6ff", { ms: 800 }); updateInv(sc); await sc.sleep(250); break;
      case "goal": {
        v.open = true; sc.hero.pose = "cheer";
        burst(sc, ctx.ex, ctx.ey - 40, 12, "heart", { speed: 90, life: 1.1, size: 9, colors: ["#ff5a8a", "#ff8ab8"], up: 60 });
        if (sc.L.rooms[i].goal === "C") burst(sc, ctx.ex, ctx.ey - 20, 16, "star", { speed: 150, life: 0.9, size: 5, colors: ["#ffe14a"], up: 80 });
        sfx.tone(784, 0.15, "triangle", 0.1); sfx.tone(1047, 0.3, "triangle", 0.1, 0, 0.12);
        await sc.sleep(600); break;
      }
      case "step": break;
    }
  }

  // ---------------------------------------------- tower move
  function updateInv(sc, shieldDelta = 0) {
    const st = sc.st, keys = st.keys, sh = Math.max(0, st.shield + shieldDelta);
    const parts = []; if (keys > 0) parts.push(`🔑 ${keys}`); if (sh > 0) parts.push(`🛡️ ${sh}`);
    invEl.innerHTML = parts.join(" &nbsp;"); invEl.style.display = parts.length && !sc.demo ? "" : "none";
  }
  async function towerMove(sc, i) {
    const L = sc.L, r = L.rooms[i], res = T.enter(L, sc.st, i);
    sc.busy = true; sc.hover = -1;
    const hasItem = r.add || r.mul > 1 || r.sub || r.div > 1;
    const dest = spot(sc, i, r.e ? "heroVs" : hasItem || r.goal ? "heroItem" : "hero");
    await jump(sc, dest.x, dest.y);
    const R = sc.rects[i], cp = spot(sc, i, "content");
    const ctx = { s: HERO_S, ex: cp.x, ey: cp.y, koX: R.x + 56, boss: r.boss, badgeY: r.e ? Math.max(R.y + 14, cp.y - A.enemyHeight(A.enemyKind(r.e), r.boss) * MON_S - 14) : R.y + 15 };
    const prevState = sc.st;
    for (const e of res.ev) {
      // keys/shields picked up update the inventory as they happen
      if (e.k === "key") sc.st = Object.assign({}, sc.st, { keys: res.s.keys });
      if (e.k === "shield") sc.st = Object.assign({}, sc.st, { shield: res.s.shield });
      if (e.k === "unlock") { sc.st = Object.assign({}, sc.st, { keys: prevState.keys - 1 }); updateInv(sc); }
      await playEvent(sc, e, i, ctx);
    }
    sc.st = res.s; updateInv(sc);
    if (res.dead) return finishLose(sc, res, r);
    sc.vis[i].gone = true;
    if (!res.win) { const c = spot(sc, i, "hero"); if (Math.abs(c.x - sc.hero.x) > 3) { sc.hero.pose = "walk"; const x0 = sc.hero.x; await sc.tween(220, k => { sc.hero.x = x0 + (c.x - x0) * k; }); sc.hero.pose = "idle"; } }
    // bridges + cage
    for (let t = 1; t < L.towers.length; t++) if (sc.bridge[t] < 1 && T.towerOpen(L, sc.st, t)) await openTower(sc, t);
    if (L.goal >= 0 && sc.cage === 0 && (sc.st.mask & L.enemyMask) === L.enemyMask) {
      sfx.tone(523, 0.2, "triangle", 0.1); sfx.tone(784, 0.3, "triangle", 0.1, 0, 0.15);
      floatText(sc, "FREE HER!", spot(sc, L.goal, "content").x, sc.rects[L.goal].y + 20, "#ff8ab8", { ms: 1100, size: 0.8 });
      await sc.tween(500, k => { sc.cage = k; }, ez.out);
    }
    if (res.win) return finishWin(sc);
    sc.busy = false;
    checkStuck(sc);
    return "ok";
  }
  async function openTower(sc, t) {
    sfx.boom(); sc.shake = 9;
    const x = sc.towerX[t], R0 = sc.rects[sc.L.towers[t][0]];
    burst(sc, x + 4, R0.floor - 20, 16, "debris", { speed: 110, life: 0.9, size: 7, g: 500, colors: [sc.pal.stone, sc.pal.stone2], up: 120 });
    floatText(sc, "BRIDGE DOWN!", x + TW / 2, R0.y + 10, "#ffe14a", { ms: 1000, size: 0.85 });
    await sc.tween(620, k => { sc.bridge[t] = k; sc.dim[t] = 1 - k; }, ez.back);
    sc.bridge[t] = 1; sc.dim[t] = 0; sfx.hit(); sc.shake = 5;
    burst(sc, x - GAP / 2, R0.floor + 2, 8, "smoke", { speed: 50, life: 0.5, size: 5, colors: ["rgba(255,255,255,.7)"] });
  }
  function checkStuck(sc) {
    if (sc.demo || sc.backdrop || sc.over) return;
    const L = sc.L;
    const safe = L.type === "tower"
      ? T.options(L, sc.st).some(i => !T.enter(L, sc.st, i).dead)
      : T.dOptions(L, sc.st).some(i => !T.dEnter(L, sc.st, i).dead);
    if (safe) return;
    const any = L.type === "tower" ? T.options(L, sc.st).length : T.dOptions(L, sc.st).length;
    if (L.type === "dungeon" && !any) {
      sc.over = true;
      AK.toast("DEAD END!", RED);
      sc.sleep(900).then(() => { if (S === sc) AK.levelLost({ title: "DEAD END!", sub: "No tiles left to step on. Plan your route to the boss!", emoji: "🕳️" }); });
    } else {
      sc.over = true;
      AK.toast("No safe move left…", "#ffb0b0");
      sc.sleep(1100).then(() => { if (S === sc) AK.levelLost({ title: "STUCK!", sub: "Every room left would beat you. Try a different order!", emoji: "🤔" }); });
    }
  }
  async function finishLose(sc, res, r) {
    sc.over = true; sc.busy = true;
    await sc.sleep(sc.demo ? 300 : 800);
    if (sc.demo || S !== sc) return "dead";
    const v = r.e || r.v, p = sc.shown;
    const sub = res.dead === "fight"
      ? (r.boss || (r.k === "boss") ? `The boss (${fmt(v)}) crushed your ${fmt(res.ev.find(e => e.k === "lose") ? sc.st.power : p)}. Grow stronger first!`
        : `${fmt(v)} beats ${fmt(sc.st.power)}${v === sc.st.power ? " — a tie isn't enough, you need MORE" : ""}. Pick smaller numbers first!`)
      : "That trap drained every last bit of power.";
    AK.levelLost({ title: "FAIL!", sub, emoji: res.dead === "fight" ? "😵" : "💀" });
    return "dead";
  }
  async function finishWin(sc) {
    sc.over = true; sc.busy = true; sc.hero.pose = "cheer";
    burst(sc, sc.hero.x, sc.hero.y - 40, 20, "star", { speed: 200, life: 0.9, size: 5, colors: ["#ffe14a", "#fff", "#7dff8a"], up: 60 });
    sfx.levelup();
    await sc.sleep(sc.demo ? 700 : 1000);
    if (sc.demo || S !== sc) return "win";
    const stars = T.stars(sc.best, sc.st.power), n = sc.level;
    AK.levelWon(stars, 10 + n * 4 + stars * 5);
    return "win";
  }

  // ---------------------------------------------- dungeon move
  async function dungeonMove(sc, i) {
    const D = sc.L, c = D.cells[i], res = T.dEnter(D, sc.st, i), from = sc.st.at, e = res.ev[0];
    sc.busy = true; sc.hover = -1;
    const fight = c.k === "enemy" || c.k === "boss";
    const dest = spot(sc, i, fight ? "heroVs" : "heroItem");
    // the tile you leave crumbles
    sc.vis[from].gone = true;
    sc.tween(520, k => { sc.vis[from].fall = k; }, ez.lin).then(() => { sc.vis[from].fall = 1; });
    burst(sc, D.cells[from].x * 100 + 50, D.cells[from].y * 100 + 70, 10, "debris", { speed: 90, life: 0.8, size: 8, g: 420, colors: [sc.pal.stone, sc.pal.stone2], up: 60 });
    sfx.noise(0.5, 0.2, 300, "lowpass");
    await jump(sc, dest.x, dest.y, 340);
    const cp = spot(sc, i, "content");
    await playEvent(sc, e, i, { s: 0.6, ex: cp.x, ey: cp.y, koX: c.x * 100 + 42, boss: c.k === "boss", badgeY: c.y * 100 + 17 });
    sc.st = res.s;
    if (res.dead) return finishLose(sc, res, c);
    sc.vis[i].gone = true;
    if (res.win) return finishWin(sc);
    const hp = spot(sc, i, "hero");
    if (Math.abs(hp.x - sc.hero.x) > 3) { const x0 = sc.hero.x; sc.hero.pose = "walk"; await sc.tween(180, k => { sc.hero.x = x0 + (hp.x - x0) * k; }); sc.hero.pose = "idle"; }
    sc.busy = false;
    checkStuck(sc);
    return "ok";
  }

  // ------------------------------------------------------------------ input
  function tryMove(sc, i) {
    if (sc.busy || sc.over || i < 0) return;
    if (sc.L.type === "tower") {
      const why = T.blocked(sc.L, sc.st, i);
      if (why === "done") return;
      if (why === "bridge") { sfx.tone(180, 0.15, "square", 0.08); AK.toast("Clear this tower first!", "#ffd0a0"); return; }
      if (why === "lock") { sfx.tone(180, 0.15, "square", 0.08); AK.toast("🔒 Find a key first!", "#ffe14a"); sc.vis[i].bp = 1; setTimeout(() => { sc.vis[i].bp = 0; }, 300); return; }
      if (why === "cage") { sfx.tone(180, 0.15, "square", 0.08); AK.toast("Beat every monster first!", "#ffb0d8"); return; }
      towerMove(sc, i);
    } else {
      if (!T.dOptions(sc.L, sc.st).includes(i)) { if (i !== sc.st.at) { sfx.tone(180, 0.12, "square", 0.06); AK.toast("Step to a touching tile", "#ffd0a0"); } return; }
      dungeonMove(sc, i);
    }
  }
  function canInput() { return S && S.input && !S.demo && !S.backdrop && !AK.paused && AK.playing; }
  function evPos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }; }
  function heroHit(sc, p) {
    const s = sc.L.type === "tower" ? HERO_S : 0.6, a = toScreen(sc, sc.hero.x, sc.hero.y), hh = 80 * s * sc.k, hw = 34 * s * sc.k;
    return p.x > a.x - hw && p.x < a.x + hw && p.y > a.y - hh && p.y < a.y + 10;
  }
  let press = null;
  cv.addEventListener("pointerdown", e => {
    if (!canInput()) return;
    const sc = S, p = evPos(e); sc.touched = true; hideHint();
    if (sc.busy || sc.over) return;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (heroHit(sc, p)) { sc.drag = { x: p.x, y: p.y, sx: p.x, sy: p.y }; sfx.tap(); }
    else press = { x: p.x, y: p.y, room: roomAt(sc, p.x, p.y) };
  });
  cv.addEventListener("pointermove", e => {
    if (!canInput()) return;
    const sc = S, p = evPos(e);
    if (sc.drag) { sc.drag.x = p.x; sc.drag.y = p.y; sc.hover = roomAt(sc, p.x, p.y); }
    else if (e.pointerType === "mouse") sc.hover = sc.busy ? -1 : roomAt(sc, p.x, p.y);
  });
  const up = e => {
    if (!S) return;
    const sc = S, p = evPos(e);
    if (sc.drag) {
      const d = sc.drag; sc.drag = null; sc.hover = -1;
      if (!canInput()) return;
      const i = roomAt(sc, p.x, p.y);
      if (Math.hypot(p.x - d.sx, p.y - d.sy) > 10 && i >= 0 && i !== sc.st.at) tryMove(sc, i);
      else if (i === sc.st.at || i < 0) AK.toast(sc.L.type === "tower" ? "Drag me into a room!" : "Tap a glowing tile!", "#cfe4ff");
    } else if (press && canInput()) {
      const i = roomAt(sc, p.x, p.y);
      if (i >= 0 && i === press.room) tryMove(sc, i);
    }
    press = null;
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", () => { if (S) { S.drag = null; S.hover = -1; } press = null; });

  // ------------------------------------------------------------------ tips & tutorial hand
  let tipTimer = 0, hint = null;
  function showTip(html, ms = 6000) {
    tipEl.innerHTML = html; tipEl.classList.add("on");
    clearTimeout(tipTimer); tipTimer = setTimeout(() => tipEl.classList.remove("on"), ms);
  }
  function hideTip() { clearTimeout(tipTimer); tipEl.classList.remove("on"); }
  function hideHint() { if (hint) { hint.remove(); hint = null; } }
  function features(n) {
    const src = T.LEVELS[n], f = new Set();
    if (src.grid) { f.add("dungeon"); return f; }
    const all = src.towers.join(" ");
    if (src.towers.length > 2) f.add("bridge");
    if (/\+\d/.test(all)) f.add("add");
    if (/x2/.test(all)) f.add("mul");
    if (/x3/.test(all)) f.add("mul3");
    if (/(^|\s|&)-\d/.test(all)) f.add("sub");
    if (/\/2/.test(all)) f.add("div");
    if (/K/.test(all)) f.add("key");
    if (/S/.test(all)) f.add("shield");
    if (/P/.test(all)) f.add("P");
    if (/C/.test(all)) f.add("C");
    if (/B\d/.test(all)) f.add("boss");
    return f;
  }
  const TIPS = {
    first: "Drag <b>Sir Bram</b> into a room with a <b class=g>smaller</b> number. Beat it to absorb its power!",
    bridge: "Beat every monster in a tower to lower the <b>bridge</b> to the next one.",
    boss: "Bosses are huge. Grow strong on the small fry first!",
    add: "<b class=y>Potions</b> add to your power.",
    mul: "<b class=y>Swords ×2</b> double your power — grab them as <b>late</b> as you can!",
    mul3: "<b class=y>×3 swords</b> triple you. Save them for the very end!",
    sub: "<b class=p>Spikes</b> drain power. Skip them unless you must.",
    div: "<b class=p>Cursed chests ÷2</b> halve you. If you need one, open it while you're <b>weak</b>!",
    key: "Grab a <b class=y>🔑 key</b> to open a locked room.",
    shield: "A <b>🛡️ shield</b> blocks the next trap or curse.",
    P: "Beat every monster, then free the <b>princess</b>!",
    C: "Beat every monster, then claim the <b>treasure</b>!",
    dungeon: "<b>Numbers Dungeon!</b> Tap a touching tile to step on it — the floor <b>crumbles</b> behind you. Reach the boss stronger than it!",
  };
  function levelTips(n) {
    const seen = new Set(); for (let i = 0; i < n; i++) features(i).forEach(f => seen.add(f));
    const now = [...features(n)].filter(f => !seen.has(f) && TIPS[f]);
    if (n === 0) now.unshift("first");
    return now.slice(0, 2).map(f => TIPS[f]);
  }
  async function tutorialHand(sc) {
    await sc.sleep(1700);
    const sol = T.solve(sc.L);
    while (S === sc && !sc.touched && !sc.over) {
      if (AK.paused) { await sc.sleep(300); continue; }
      const target = sol.path[0], a = toScreen(sc, sc.hero.x, sc.hero.y - 30);
      const tp = sc.L.type === "tower" ? spot(sc, target, "content") : { x: sc.L.cells[target].x * 100 + 50, y: sc.L.cells[target].y * 100 + 80 };
      const b = toScreen(sc, tp.x, tp.y - 30);
      hideHint(); hint = AK.hand(a.x, a.y, false);
      await sc.sleep(350); if (!hint || S !== sc || sc.touched) break;
      hint.press(); await hint.move(b.x, b.y, 900); if (!hint || S !== sc || sc.touched) break;
      await sc.sleep(700);
    }
    if (S === sc) hideHint();
  }

  // ------------------------------------------------------------------ level setup
  function newScene(L, opts) {
    halt(); hideHint();
    const sc = new Scene(L, opts);
    if (L.type === "tower") {
      sc.bridge = L.towers.map((_, t) => t === 0 || T.towerOpen(L, sc.st, t) ? 1 : 0);
      sc.dim = sc.bridge.map(b => 1 - b);
      sc.cage = 0;
    }
    S = sc; layout(sc); run();
    return sc;
  }
  function start(n) {
    const L = T.build(n), chapter = Math.min(3, Math.floor(n / 10));
    const sc = newScene(L, { level: n, chapter });
    sc.best = T.solve(L).best;
    ui.style.display = "";
    goalEl.innerHTML = `<b class=y>★★★</b> finish with <b>${fmt(sc.best)}</b>`;
    updateInv(sc);
    hideTip();
    const tips = levelTips(n);
    if (tips.length) setTimeout(() => { if (S === sc) showTip(tips.join("<br>"), 7000); }, 1500);
    if (n === 0 || n === 1 || n === 4) tutorialHand(sc);
  }
  function stop() { halt(); hideHint(); hideTip(); ui.style.display = "none"; press = null; }

  // ------------------------------------------------------------------ the ad
  async function demo(ak) {
    ui.style.display = "none";
    let sc = newScene(T.build(DEMO_LEVEL), { demo: true, chapter: 0 });
    sc.speed = 1.2;
    const L = sc.L, idx = tok => L.rooms.findIndex(r => r.tok === tok);
    const kill = ak.splash("Only <em>2%</em> can climb this tower!");
    await ak.wait(1300); if (!ak.alive()) return;
    async function drag(i) {
      const a = toScreen(sc, sc.hero.x, sc.hero.y - 30), p = spot(sc, i, "content"), b = toScreen(sc, p.x - 6, p.y - 30);
      const hd = ak.hand(a.x + 30, a.y + 40, false);
      await hd.move(a.x, a.y, 380); if (!ak.alive()) return hd.remove();
      await hd.press(); if (!ak.alive()) return hd.remove();
      sc.drag = { x: a.x, y: a.y }; sfx.tap();
      const t0 = performance.now(), ms = 620;
      const mv = hd.move(b.x, b.y, ms);
      await new Promise(res => { (function f() { const k = Math.min(1, (performance.now() - t0) / ms), e = ez.io(k); if (sc.drag) { sc.drag.x = a.x + (b.x - a.x) * e; sc.drag.y = a.y + (b.y - a.y) * e; } if (k < 1 && ak.alive()) requestAnimationFrame(f); else res(); })(); });
      await mv; sc.drag = null; hd.remove();
    }
    // the classic ad mistake: charge the biggest number
    await drag(idx("25")); if (!ak.alive()) return;
    const r1 = await towerMove(sc, idx("25")); if (!ak.alive()) return;
    kill();
    if (r1 === "dead") {
      sfx.fail();
      const k2 = ak.splash(`<em style="color:#ff3b3b">FAIL!</em><br>25 &gt; 10`);
      await ak.wait(1500); k2(); if (!ak.alive()) return;
    }
    sc = newScene(T.build(DEMO_LEVEL), { demo: true, chapter: 0 }); sc.speed = 1.35;
    ak.toast("Try again…", "#fff");
    await ak.wait(700); if (!ak.alive()) return;
    for (const tok of ["8", "5", "+4", "25", "B40"]) {
      await drag(idx(tok)); if (!ak.alive()) return;
      await towerMove(sc, idx(tok)); if (!ak.alive()) return;
    }
    AK.confetti(2400); sfx.win();
    ak.splash("You're in the <em>2%</em>!", 2600);
    await ak.wait(2200);
  }

  function menuBackdrop() {
    ui.style.display = "none";
    let unlocked = 0; try { unlocked = JSON.parse(localStorage.getItem("ads.tower") || "{}").unlocked || 0; } catch (e) { /* ignore */ }
    const sc = newScene(T.build({ hero: 10, towers: ["H", "8 25 5", "x2 B60"] }), { backdrop: true, input: false, chapter: Math.min(3, Math.floor(unlocked / 10)) });
    sc.vis.forEach(v => { v.gone = false; });
  }

  AK.init({
    id: "tower", title: "Power<em>Tower</em>", tagline: "Beat the smaller numbers. Absorb their power. Climb!",
    icon: "🗡️", accent: "#ffc21a", accent2: "#7a2fd0", windowTitle: "Power Tower",
    background: "linear-gradient(#4fb4ff, #a9e3ff)",
    levels: T.LEVELS.length,
    status: "Drag the knight into a room with a smaller number · R restart · P pause",
    barCredit: "Parody of Hero Wars ads",
    credit: "An original parody of the tower-climbing number puzzles from mobile game ads (Hero Wars). Not affiliated with Nexters. All code and art original.",
    levelName: n => T.LEVELS[n].grid ? "Numbers Dungeon" : CHAPTERS[Math.min(3, Math.floor(n / 10))],
    start, stop, demo, menuBackdrop,
    onPause: p => { if (p) { hideHint(); if (S) { S.drag = null; } } },
  });
  // test hook
  window.PowerTower = { get scene() { return S; }, toScreen: (x, y) => S && toScreen(S, x, y), spot: (i, role) => S && spot(S, i, role || "content") };
})();
