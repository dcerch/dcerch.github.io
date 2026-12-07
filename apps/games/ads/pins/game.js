/* Pull the Pin! — particle sim, characters' brains, rendering, input and the AdKit glue. All original. */
"use strict";
(() => {
  const A = window.PinsArt, LV = window.PINS_LEVELS;
  const qs = new URLSearchParams(location.search);
  const SPEED = Math.max(1, Math.min(8, +qs.get("speed") || 1));
  const WW = 320, WH = 500;
  const R = 4, D = 8, G = 900, DT = 1 / 120, MAXP = 1800, VMAX = 3.4 / DT;
  const WATER = 0, LAVA = 1, GOLD = 2, STONE = 3;
  const INVM = [1, 1, 1, 0.2], DAMP = [0.9995, 0.992, 0.998, 0.996], FRIC = [0, 0.012, 0.015, 0.2];
  const OUTER = [[22, 30, 12, 448, 1], [286, 30, 12, 448, 1], [22, 30, 276, 12, 1], [22, 466, 276, 12, 1]];
  const SIZES = { hero: [18, 38], lady: [18, 38], burglar: [20, 38], pirate: [20, 38], wolf: [34, 24], cat: [18, 18], chest: [28, 22], bomb: [18, 18], crate: [26, 26], fire: [40, 44], spikes: [0, 10] };
  const FRIEND = { hero: 1, lady: 1, cat: 1 }, ENEMY = { burglar: 1, pirate: 1, wolf: 1 };
  const SOLID = { hero: 1, lady: 1, cat: 1, burglar: 1, pirate: 1, wolf: 1, chest: 1, bomb: 1, crate: 1, fire: 1 };
  const RESCUE_AT = [5, 11, 17, 23, 29, 35];

  // ---------------------------------------------------------------- particles
  const px = new Float32Array(MAXP), py = new Float32Array(MAXP), ox = new Float32Array(MAXP), oy = new Float32Array(MAXP);
  const vx = new Float32Array(MAXP), vy = new Float32Array(MAXP);
  const heat = new Uint8Array(MAXP), pt = new Uint8Array(MAXP), conv = new Uint8Array(MAXP), touch = new Uint8Array(MAXP), tent = new Int16Array(MAXP), seedA = new Float32Array(MAXP);
  let np = 0;
  const GX0 = -24, GY0 = -40, CS = 8, GCW = Math.ceil((WW + 48) / CS), GCH = Math.ceil((WH + 90) / CS), NC = GCW * GCH;
  const cStart = new Int32Array(NC + 1), cCount = new Int32Array(NC), sorted = new Int32Array(MAXP), cellOf = new Int32Array(MAXP);
  let rs = 1;
  // sim PRNG: re-seeded per level so a given pull sequence always plays out identically
  const rng = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  // cosmetic PRNG (puffs, sparkles, shake): kept separate so render/frame timing never disturbs the sim
  let fr = 7919; const frng = () => { fr = (fr * 48271) % 2147483647; return fr / 2147483647; };

  function addP(t, x, y) {
    if (np >= MAXP) return -1;
    const i = np++; px[i] = ox[i] = x; py[i] = oy[i] = y; vx[i] = vy[i] = 0; pt[i] = t; conv[i] = 0; tent[i] = 0; heat[i] = 0; seedA[i] = rng(); return i;
  }
  function killP(i) { const j = --np; if (i !== j) { px[i] = px[j]; py[i] = py[j]; ox[i] = ox[j]; oy[i] = oy[j]; vx[i] = vx[j]; vy[i] = vy[j]; pt[i] = pt[j]; conv[i] = conv[j]; tent[i] = tent[j]; touch[i] = touch[j]; seedA[i] = seedA[j]; heat[i] = heat[j]; } }

  function buildGrid() {
    cCount.fill(0);
    for (let i = 0; i < np; i++) {
      let cx = ((px[i] - GX0) / CS) | 0, cy = ((py[i] - GY0) / CS) | 0;
      if (cx < 0) cx = 0; else if (cx >= GCW) cx = GCW - 1; if (cy < 0) cy = 0; else if (cy >= GCH) cy = GCH - 1;
      const c = cy * GCW + cx; cellOf[i] = c; cCount[c]++;
    }
    let s = 0; for (let c = 0; c < NC; c++) { cStart[c] = s; s += cCount[c]; } cStart[NC] = s;
    cCount.fill(0);
    for (let i = 0; i < np; i++) { const c = cellOf[i]; sorted[cStart[c] + cCount[c]++] = i; }
  }
  function solvePairs(first) {
    for (let i = 0; i < np; i++) {
      const c = cellOf[i], cx = c % GCW, cy = (c / GCW) | 0, ti = pt[i];
      for (let yy = cy - 1; yy <= cy + 1; yy++) {
        if (yy < 0 || yy >= GCH) continue;
        for (let xx = cx - 1; xx <= cx + 1; xx++) {
          if (xx < 0 || xx >= GCW) continue;
          const cc = yy * GCW + xx;
          for (let k = cStart[cc], e = cStart[cc + 1]; k < e; k++) {
            const j = sorted[k]; if (j <= i) continue;
            let dx = px[j] - px[i], dy = py[j] - py[i], d2 = dx * dx + dy * dy;
            if (d2 >= 64) continue;
            if (d2 < 1e-4) { dx = rng() - 0.5; dy = rng() - 0.5; d2 = dx * dx + dy * dy; }
            const tj = pt[j];
            if (first && ti !== tj) react(i, j, ti, tj);
            else if (ti === STONE && tj === STONE) touch[i] = touch[j] = 1;
            const d = Math.sqrt(d2), wi = INVM[ti], wj = INVM[tj], s = (D - d) / (d * (wi + wj)) * 0.85;
            px[i] -= dx * s * wi; py[i] -= dy * s * wi; px[j] += dx * s * wj; py[j] += dy * s * wj;
          }
        }
      }
    }
  }
  function react(i, j, ti, tj) {
    // water quenches lava into stone; fresh hot stone keeps quenching the lava it touches, so the crust grows down
    if (ti === WATER && tj === LAVA) { conv[j] = 16; if (rng() < 0.25) conv[i] = 1; }
    else if (ti === LAVA && tj === WATER) { conv[i] = 16; if (rng() < 0.25) conv[j] = 1; }
    else if (ti === STONE && tj === LAVA && heat[i] > 1) conv[j] = Math.max(conv[j], heat[i] + 1);
    else if (tj === STONE && ti === LAVA && heat[j] > 1) { conv[i] = Math.max(conv[i], heat[j] + 1); }
    else if (ti === GOLD && tj === LAVA) conv[i] = 2;
    else if (tj === GOLD && ti === LAVA) conv[j] = 2;
  }

  // ---------------------------------------------------------------- static colliders
  // {k:0 rect x0,y0,x1,y1} {k:1 capsule ax,ay,bx,by,r} {k:2 pin}
  function capPts(c) {
    if (c.k === 1) return c;
    const p = c.pin, s = p.slide; return { ax: p.ax + p.dx * s, ay: p.ay + p.dy * s, bx: p.bx + p.dx * s, by: p.by + p.dy * s, r: p.r };
  }
  function solveCols(cols) {
    for (const c of cols) {
      if (c.k === 0) {
        const x0 = c.x0 - R, x1 = c.x1 + R, y0 = c.y0 - R, y1 = c.y1 + R;
        for (let i = 0; i < np; i++) {
          const x = px[i], y = py[i];
          if (x <= x0 || x >= x1 || y <= y0 || y >= y1) continue;
          const cx = x < c.x0 ? c.x0 : x > c.x1 ? c.x1 : x, cy = y < c.y0 ? c.y0 : y > c.y1 ? c.y1 : y;
          const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
          if (d2 > 1e-6) { if (d2 >= R * R) continue; const d = Math.sqrt(d2), k = (R - d) / d; px[i] += dx * k; py[i] += dy * k; }
          else {
            const l = x - c.x0, r = c.x1 - x, t = y - c.y0, b = c.y1 - y, m = Math.min(l, r, t, b);
            if (m === t) py[i] = c.y0 - R; else if (m === b) py[i] = c.y1 + R; else if (m === l) px[i] = c.x0 - R; else px[i] = c.x1 + R;
          }
          touch[i] = 1;
        }
      } else {
        const q = capPts(c), ex = q.bx - q.ax, ey = q.by - q.ay, l2 = ex * ex + ey * ey, rr = q.r + R;
        const mnx = Math.min(q.ax, q.bx) - rr, mxx = Math.max(q.ax, q.bx) + rr, mny = Math.min(q.ay, q.by) - rr, mxy = Math.max(q.ay, q.by) + rr;
        for (let i = 0; i < np; i++) {
          const x = px[i], y = py[i];
          if (x <= mnx || x >= mxx || y <= mny || y >= mxy) continue;
          let t = ((x - q.ax) * ex + (y - q.ay) * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const cx = q.ax + ex * t, cy = q.ay + ey * t;
          let dx = x - cx, dy = y - cy; const d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr) continue;
          let d = Math.sqrt(d2);
          if (d < 0.6) { // on the axis: push back toward the side it came from
            const ln = Math.sqrt(l2), nx = -ey / ln, ny = ex / ln, side = ((ox[i] - q.ax) * nx + (oy[i] - q.ay) * ny) >= 0 ? 1 : -1;
            dx = nx * side; dy = ny * side; d = 1; px[i] = cx + dx * rr; py[i] = cy + dy * rr;
          } else { const k = (rr - d) / d; px[i] += dx * k; py[i] += dy * k; }
          touch[i] = 1;
        }
      }
    }
  }
  function solidAt(x, y, pad = 0) {
    for (const c of L.cols) {
      if (c.k === 0) { if (x > c.x0 - pad && x < c.x1 + pad && y > c.y0 - pad && y < c.y1 + pad) return true; }
      else {
        const q = capPts(c), ex = q.bx - q.ax, ey = q.by - q.ay, l2 = ex * ex + ey * ey;
        let t = ((x - q.ax) * ex + (y - q.ay) * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = x - q.ax - ex * t, dy = y - q.ay - ey * t; if (dx * dx + dy * dy < (q.r + pad) * (q.r + pad)) return true;
      }
    }
    return false;
  }
  function solveEnts(first) {
    const es = L.ents;
    for (let k = 0; k < es.length; k++) {
      const e = es[k]; if (!SOLID[e.t] || e.gone || e.dead === "squash") continue;
      const x0 = e.x - e.w / 2, x1 = e.x + e.w / 2, y0 = e.y - e.h, y1 = e.y;
      const gr = e.ground && e.hard && (FRIEND[e.t] || ENEMY[e.t]);
      for (let i = 0; i < np; i++) {
        const x = px[i], y = py[i];
        if (x <= x0 - R || x >= x1 + R || y <= y0 - R || y >= y1 + R) continue;
        const cx = x < x0 ? x0 : x > x1 ? x1 : x, cy = y < y0 ? y0 : y > y1 ? y1 : y;
        const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
        if (d2 > 1e-6) {
          if (d2 >= R * R) continue; const d = Math.sqrt(d2), kk = (R - d) / d;
          // a character standing on the floor never shoves particles into the floor (that makes them jitter)
          if (gr && dy > 0) px[i] += (x < e.x ? -1 : 1) * (R - d) * 0.5; else { px[i] += dx * kk; py[i] += dy * kk; }
        }
        else {
          const l = x - x0, r = x1 - x, t = y - y0, b = gr ? 1e9 : y1 - y, m = Math.min(l, r, t, b);
          if (m === t) py[i] = y0 - R; else if (m === b) py[i] = y1 + R; else if (m === l) px[i] = x0 - R; else px[i] = x1 + R;
        }
        if (first) tent[i] = k + 1;
      }
    }
  }

  // ---------------------------------------------------------------- level runtime
  let L = null, mode = "play", raf = 0, last = 0, onEnd = null;
  const tries = {};
  function build(def, idx, m) {
    rs = 12345 + idx * 77; np = 0; mode = m;
    const walls = OUTER.map(w => w.slice()).concat((def.walls || []).map(w => w.slice()));
    L = {
      def, idx, walls, ramps: (def.ramps || []).map(r => r.slice()), br: (def.br || []).map(b => ({ x: b[0], y: b[1], w: b[2], h: b[3], alive: true })),
      pins: [], ents: [], cols: [], fx: [], goldTotal: 0, collected: 0, lost: 0, state: "play", quiet: 0, meltT: 0, fireT: 0, t: 0, simT: 0,
      cam: { z: 1, tz: 1, fx: 160, fy: 250, tfx: 160, tfy: 250 }, shake: 0, timeScale: 1, endT: 0, endKind: null, pulls: 0, sfxT: {}, hintStep: 0
    };
    for (const w of walls) L.cols.push({ k: 0, x0: w[0], y0: w[1], x1: w[0] + w[2], y1: w[1] + w[3] });
    for (const r of L.ramps) L.cols.push({ k: 1, ax: r[0], ay: r[1], bx: r[2], by: r[3], r: r[4] / 2 });
    for (const b of L.br) { b.col = { k: 0, x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h }; L.cols.push(b.col); }
    (def.pins || []).forEach((p, i) => {
      const dx = p[2] - p[0], dy = p[3] - p[1], len = Math.hypot(dx, dy);
      const pin = { i, ax: p[0], ay: p[1], bx: p[2], by: p[3], dx: dx / len, dy: dy / len, len, r: 4, slide: 0, state: 0, t: 0, alpha: 1 };
      pin.col = { k: 2, pin }; L.pins.push(pin); L.cols.push(pin.col);
    });
    for (const f of def.fl || []) {
      const t = { w: WATER, l: LAVA, g: GOLD, s: STONE }[f[0]], [, x, y, w, h] = f, rowH = D * 0.87;
      for (let row = 0, yy = y + h - R; yy >= y + R - 0.01; yy -= rowH, row++)
        for (let xx = x + R + (row % 2 ? R : 0); xx <= x + w - R + 0.01; xx += D) { addP(t, xx + (rng() - 0.5) * 0.3, yy); if (t === GOLD) L.goldTotal++; }
    }
    for (const d of def.ents || []) {
      const [t, x, y, w] = d, sz = SIZES[t];
      const e = { t, x, y, w: t === "spikes" ? w : sz[0], h: sz[1], vx: 0, vy: 0, dir: x > 160 ? -1 : 1, alive: true, dead: null, mood: "idle", walking: false,
        ground: true, static: t === "spikes" || t === "fire", sub: 0, fuse: 0, burn: 0, seed: frng() * 3, ai: 0, tx: null, lit: false, embers: 0, wet: 0, scorch: 0 };
      if (FRIEND[t] && t !== "hero") e.dir = -1;
      L.ents.push(e);
    }
    L.hero = L.ents.find(e => e.t === "hero");
    L.goalEnt = L.ents.find(e => e.t === (def.goal === "chest" ? "chest" : def.goal === "lady" ? "lady" : def.goal === "cat" ? "cat" : def.goal === "fire" ? "fire" : "-"));
    if (L.hero && L.goalEnt && L.goalEnt.t !== "fire") L.hero.dir = L.goalEnt.x > L.hero.x ? 1 : -1;
    L.need = def.goal === "gold" ? Math.max(1, Math.ceil(L.goldTotal * (def.need || 0.5))) : 0;
    L.free = freeSpots();
    layout(); renderBg();
  }
  function freeSpots() {
    const out = [], def = L.def;
    for (let y = 70; y < 450; y += 62) for (let x = 64; x < 270; x += 64) {
      const box = [x - 22, y - 18, x + 22, y + 18];
      const hit = (a) => !(a[2] < box[0] || a[0] > box[2] || a[3] < box[1] || a[1] > box[3]);
      if (L.walls.some(w => hit([w[0] - 4, w[1] - 4, w[0] + w[2] + 4, w[1] + w[3] + 4]))) continue;
      if ((def.fl || []).some(f => hit([f[1], f[2] - 8, f[1] + f[3], f[2] + f[4] + 8]))) continue;
      if (L.ramps.some(r => hit([Math.min(r[0], r[2]) - 6, Math.min(r[1], r[3]) - 6, Math.max(r[0], r[2]) + 6, Math.max(r[1], r[3]) + 6]))) continue;
      if (L.pins.some(p => hit([Math.min(p.ax, p.bx) - 6, Math.min(p.ay, p.by) - 6, Math.max(p.ax, p.bx) + 6, Math.max(p.ay, p.by) + 6]))) continue;
      if (L.br.some(b => hit([b.x, b.y, b.x + b.w, b.y + b.h]))) continue;
      if (L.ents.some(e => hit([e.x - e.w / 2 - 6, e.y - e.h - 30, e.x + e.w / 2 + 6, e.y]))) continue;
      if (((x * 7 + y * 3) / 64 | 0) % 3 === 0) continue;
      out.push([x, y]);
    }
    return out;
  }

  // ---------------------------------------------------------------- entities
  function feetSolid(e, y) { return solidAt(e.x - e.w / 2 + 2, y) || solidAt(e.x, y) || solidAt(e.x + e.w / 2 - 2, y); }
  function partSupport(e, y) {
    let n = 0; const x0 = e.x - e.w / 2 + 1, x1 = e.x + e.w / 2 - 1, wet = e.t === "crate";
    for (let i = 0; i < np; i++) { if (pt[i] === WATER && !wet) continue; if (px[i] > x0 && px[i] < x1 && py[i] > y - 1 && py[i] < y + R + 2.5) if (++n >= 3) return true; }
    return false;
  }
  function sideBlocked(e, nx) {
    const lead = nx + Math.sign(nx - e.x) * e.w / 2;
    return solidAt(lead, e.y - 20) || solidAt(lead, e.y - e.h / 2) || solidAt(lead, e.y - e.h + 3);
  }
  function entPhys(e) {
    if (e.static || e.gone) return;
    if (e.t === "crate") {
      let n = 0, top = 1e9;
      for (let i = 0; i < np; i++) if (pt[i] === WATER && Math.abs(px[i] - e.x) < e.w / 2 + 8 && py[i] > e.y - e.h - 30 && py[i] < e.y + 8) { n++; if (py[i] < top) top = py[i]; }
      if (n > 6 && top < e.y - 2) { const target = top + e.h * 0.55; e.vy += (target < e.y ? -1 : 0.3) * G * 1.6 * DT; e.vy *= 0.93; }
    }
    e.vy = Math.min(e.vy + G * DT, 480);
    const ny = e.y + e.vy * DT;
    if (e.vy >= 0) {
      if (feetSolid(e, ny + 0.75)) {
        let yy = ny + 0.75, k = 0; while (k++ < 80 && feetSolid(e, yy)) yy -= 0.25;
        landed(e); e.y = yy; e.vy = 0; e.ground = true; e.hard = true;
      } else if (partSupport(e, ny)) { landed(e); e.vy = 0; e.ground = true; e.hard = false; }
      else { e.y = ny; e.ground = false; e.hard = false; }
    } else { e.y = ny; e.ground = false; e.hard = false; }
    if (e.vx && e.alive) {
      const nx = e.x + e.vx * DT;
      if (!sideBlocked(e, nx)) { e.x = nx; let k = 0; while (k++ < 84 && feetSolid(e, e.y - 0.5)) e.y -= 0.25; }
      else { e.vx = 0; e.walking = false; }
    }
    if (e.y > WH + 40) { e.gone = true; if (e.alive) die(e, "ko"); }
    // spikes
    if (e.alive && (FRIEND[e.t] || ENEMY[e.t])) for (const s of L.ents) if (s.t === "spikes" && Math.abs(e.x - s.x) < s.w / 2 + e.w / 2 - 4 && e.y > s.y - 10 && e.y < s.y + 4 && !spikeCovered(s)) die(e, "spike");
    // crate squash
    if (e.t === "crate" && e.vy > 140) for (const o of L.ents) if (o.alive && (FRIEND[o.t] || ENEMY[o.t]) && Math.abs(o.x - e.x) < (o.w + e.w) / 2 - 3 && e.y > o.y - o.h && e.y < o.y) die(o, "squash");
  }
  // spikes buried under enough stone/gold are harmless
  function spikeCovered(s) {
    if (s.coverT === L.simT) return s.cov;
    let n = 0; for (let i = 0; i < np; i++) if (pt[i] !== WATER && Math.abs(px[i] - s.x) < s.w / 2 && py[i] > s.y - 22 && py[i] < s.y) n++;
    s.coverT = L.simT; s.cov = n >= s.w / 10; return s.cov;
  }
  function landed(e) { if (!e.ground && e.vy > 200 && L.state === "play" && (FRIEND[e.t] || ENEMY[e.t])) { sfx("hit", 0.1); puff(e.x, e.y, "#c8b8a0", 5); } }
  function die(e, kind, by) {
    if (!e.alive) return;
    e.alive = false; e.dead = kind; e.vx = 0; e.walking = false; e.mood = "dead";
    if (kind === "squash") e.h = 8;
    if (kind === "burn" || kind === "boom") for (let k = 0; k < 6; k++) puff(e.x + (frng() - 0.5) * 14, e.y - 20 - frng() * 20, "#555", 1);
    if (ENEMY[e.t]) { sfx(kind === "burn" ? "sizzle" : "hit"); floatText(e.x, e.y - e.h - 8, kind === "burn" ? "TOASTED!" : kind === "soak" ? "SPLASH!" : "BONK!", "#fff"); return; }
    if (FRIEND[e.t]) lose(kind, e, by);
  }
  function friendsAlive() { return L.ents.filter(o => o.alive && FRIEND[o.t]); }
  function inBand(a, b, tol = 16) { return Math.abs(a.y - b.y) < tol; }
  function pathClear(e, tx, hero) {
    const dir = Math.sign(tx - e.x); if (!dir) return true;
    let y = e.y; // heroes follow the terrain (ramps, piles) with a virtual foot height
    for (let x = e.x; dir > 0 ? x < tx : x > tx; x += dir * 3) {
      const lead = x + dir * e.w / 2;
      if (hero) { let k = 0; while (k < 22 && feetSolid({ x, w: e.w }, y - 0.5)) { y -= 1; k++; } if (k >= 22) return false; }
      if (solidAt(lead, y - 20) || solidAt(lead, y - e.h / 2) || solidAt(lead, y - e.h + 3)) return false;
      if (hero) {
        let d = 0, ok = false;
        for (; d <= 30; d += 2) if (feetSolid({ x, w: e.w }, y + d + 0.75) || partSupport({ x, w: 18, t: "hero" }, y + d)) { ok = true; break; }
        if (!ok) return false;
        y += d;
      }
    }
    return true;
  }
  function hazardFree(e, tx) {
    const a = Math.min(e.x, tx) - e.w / 2 - 8, b = Math.max(e.x, tx) + e.w / 2 + 8;
    for (let i = 0; i < np; i++) if (pt[i] === LAVA && px[i] > a && px[i] < b && py[i] > e.y - 64 && py[i] < e.y + 8) return false;
    for (const o of L.ents) {
      if (o === e) continue;
      if (o.alive && ENEMY[o.t] && inBand(o, e, 30) && o.x > a - 30 && o.x < b + 30) return false;
      if (o.t === "spikes" && Math.abs(o.y - e.y) < 12 && o.x + o.w / 2 > a && o.x - o.w / 2 < b && !spikeCovered(o)) return false;
      if (o.t === "bomb" && o.fuse > 0 && !o.gone && Math.hypot(o.x - e.x, o.y - e.y) < 110) return false;
    }
    return true;
  }
  function think(e) {
    if (!e.alive || e.static) return;
    if (L.state !== "play") { e.vx = 0; e.walking = false; return; }
    if (--e.ai > 0) { e.walking = !!e.vx; return; }
    e.ai = 6; e.vx = 0;
    if (e.t === "hero") {
      let tx = null;
      const ge = L.goalEnt;
      if (ge && ge.t !== "fire" && ge.alive !== false && inBand(ge, e, 20) && Math.abs(ge.x - e.x) > (ge.w + e.w) / 2 - 4) tx = ge.x;
      if (tx === null) {
        const cand = [];
        for (let i = 0; i < np; i++) if (pt[i] === GOLD && py[i] > e.y - 34 && py[i] < e.y + 2 && vx[i] * vx[i] + vy[i] * vy[i] < 4000) {
          const d = px[i] - e.x; if (Math.abs(d) > e.w / 2 + 1) cand.push(px[i] - Math.sign(d) * (e.w / 2 - 1));
        }
        cand.sort((a, b) => Math.abs(a - e.x) - Math.abs(b - e.x));
        for (let k = 0; k < cand.length && k < 40; k += k < 4 ? 1 : 6) if (pathClear(e, cand[k], true) && hazardFree(e, cand[k])) { tx = cand[k]; break; }
      }
      if (tx !== null && pathClear(e, tx, true) && hazardFree(e, tx)) { e.vx = Math.sign(tx - e.x) * 58; e.dir = Math.sign(e.vx); }
      // mood
      let worry = false;
      for (let i = 0; i < np && !worry; i++) if (pt[i] === LAVA && Math.abs(px[i] - e.x) < 70 && Math.abs(py[i] - (e.y - 20)) < 70) worry = true;
      for (const o of L.ents) { if (o.alive && ENEMY[o.t] && Math.abs(o.x - e.x) < 150 && Math.abs(o.y - e.y) < 60) worry = true; if (o.t === "bomb" && o.fuse > 0 && !o.gone) worry = true; }
      e.mood = worry ? "worry" : "idle";
    } else if (FRIEND[e.t]) {
      let worry = false;
      for (let i = 0; i < np && !worry; i++) if (pt[i] === LAVA && Math.abs(px[i] - e.x) < 60 && Math.abs(py[i] - (e.y - 15)) < 60) worry = true;
      for (const o of L.ents) if (o.alive && ENEMY[o.t] && Math.abs(o.x - e.x) < 140 && Math.abs(o.y - e.y) < 60) worry = true;
      e.mood = worry || (L.def.goal === "fire" && !(L.goalEnt && L.goalEnt.lit)) ? "worry" : "idle";
    } else if (ENEMY[e.t]) {
      let tgt = null, best = 1e9;
      for (const f of friendsAlive()) if (f.t === "hero" && inBand(f, e, 18)) { const d = Math.abs(f.x - e.x); if (d < best) { best = d; tgt = f; } }
      if (tgt && pathClear(e, tgt.x, false)) { e.vx = Math.sign(tgt.x - e.x) * (e.t === "wolf" ? 72 : 52); e.dir = Math.sign(e.vx); }
    }
    e.walking = !!e.vx;
  }
  function contacts() {
    for (const e of L.ents) {
      if (!e.alive || !ENEMY[e.t]) continue;
      for (const f of L.ents) if (f.alive && FRIEND[f.t] && Math.abs(f.x - e.x) < (f.w + e.w) / 2 - 2 && Math.abs(f.y - e.y) < 18) { e.mood = "happy"; sfx("hit"); die(f, "ko", e.t); }
    }
    if (L.state === "play" && L.hero && L.hero.alive && L.goalEnt && L.goalEnt.t !== "fire") {
      const g2 = L.goalEnt, h = L.hero;
      if (g2.alive !== false && Math.abs(g2.x - h.x) < (g2.w + h.w) / 2 + 2 && Math.abs(g2.y - h.y) < 22) {
        if (g2.t === "chest") { g2.open = true; burst(g2.x, g2.y - 20, 14); sfx("coin"); }
        else { g2.mood = "happy"; g2.hearts = true; h.hearts = true; g2.dir = h.x < g2.x ? -1 : 1; }
        win();
      }
    }
  }
  function drown(e) {
    if (!e.alive || !ENEMY[e.t]) return; // water is harmless to friends (as in the ads) - only the baddies sink
    let n = 0; const x0 = e.x - e.w / 2 - 6, x1 = e.x + e.w / 2 + 6, y0 = e.y - e.h - 9, y1 = e.y - e.h + (ENEMY[e.t] ? 12 : 4);
    for (let i = 0; i < np; i++) if (pt[i] === WATER && px[i] > x0 && px[i] < x1 && py[i] > y0 && py[i] < y1) n++;
    if (n >= 3 && FRIEND[e.t]) { // friends only drown when actually submerged, not when a puddle lands on their head
      let m = 0; const s0 = e.y - e.h + 8, s1 = e.y - e.h + 22;
      for (let i = 0; i < np; i++) if (pt[i] === WATER && Math.abs(px[i] - e.x) < e.w / 2 + 12 && py[i] > s0 && py[i] < s1) m++;
      if (m < 3) n = 0;
    }
    e.sub = n >= 3 ? e.sub + DT : Math.max(0, e.sub - DT);
    if (e.sub > (ENEMY[e.t] ? 1.2 : 1.8)) die(e, "soak");
  }
  function explode(b) {
    b.gone = true; b.alive = false; const rad = 78, cx = b.x, cy = b.y - 9;
    sfx("boom"); L.shake = 12; L.fx.push({ k: "ring", x: cx, y: cy, life: 0, max: 0.45 }); L.fx.push({ k: "flash", life: 0, max: 0.25 });
    for (let k = 0; k < 14; k++) puff(cx + (frng() - 0.5) * 40, cy + (frng() - 0.5) * 40, k % 2 ? "#444" : "#ff9a3a", 1);
    for (const e of L.ents) {
      if (e === b || e.gone) continue;
      const d = Math.hypot(e.x - cx, e.y - e.h / 2 - cy);
      if (d > rad) continue;
      if (FRIEND[e.t] || ENEMY[e.t]) die(e, "boom");
      else if (e.t === "crate") { e.gone = true; debris(e.x, e.y - 13, "#c98a45", 10); }
      else if (e.t === "bomb" && !e.fuse) e.fuse = 0.15;
    }
    let broke = false;
    for (const w of L.br) {
      if (!w.alive) continue;
      const qx = Math.max(w.x, Math.min(cx, w.x + w.w)), qy = Math.max(w.y, Math.min(cy, w.y + w.h));
      if (Math.hypot(qx - cx, qy - cy) < rad) { w.alive = false; broke = true; L.cols.splice(L.cols.indexOf(w.col), 1); debris(w.x + w.w / 2, w.y + w.h / 2, "#8a6a52", 18); }
    }
    for (let i = 0; i < np; i++) {
      const dx = px[i] - cx, dy = py[i] - cy, d = Math.hypot(dx, dy);
      if (d < rad && pt[i] === LAVA) { conv[i] = 1; continue; } // the blast scorches the fuse lava into rock
      if (d < rad && d > 0.1) { const f = (1 - d / rad) * 380 / d; ox[i] = px[i] - dx * f * DT; oy[i] = py[i] - dy * f * DT; }
    }
    if (broke) renderBg();
  }

  // ---------------------------------------------------------------- simulation step
  function step() {
    const ents = L.ents;
    for (let i = 0; i < np; i++) {
      let x = vx[i], y = vy[i] + G * DT; const sp = x * x + y * y;
      if (sp > VMAX * VMAX) { const k = VMAX / Math.sqrt(sp); x *= k; y *= k; }
      ox[i] = px[i]; oy[i] = py[i]; px[i] += x * DT; py[i] += y * DT; touch[i] = 0; tent[i] = 0;
      if (pt[i] === WATER) px[i] += (rng() - 0.5) * 0.12;
    }
    buildGrid();
    solvePairs(true); solveCols(L.cols); solveEnts(true);
    solvePairs(false); solveCols(L.cols); solveEnts(false);
    for (let i = 0; i < np; i++) {
      const t = pt[i], dm = DAMP[t] * (touch[i] ? 1 - FRIC[t] : 1);
      vx[i] = (px[i] - ox[i]) / DT * dm; vy[i] = (py[i] - oy[i]) / DT * dm;
    }
    // reactions
    for (let i = np - 1; i >= 0; i--) {
      if (conv[i] === 1 || conv[i] > 2) { if (pt[i] !== STONE) { pt[i] = STONE; heat[i] = conv[i] > 2 ? conv[i] - 2 : 0; vx[i] *= 0.3; vy[i] *= 0.3; if (frng() < 0.35) steam(px[i], py[i]); sfx("sizzle", 0.35); } conv[i] = 0; }
      else if (conv[i] === 2) { puff(px[i], py[i], "#3a3a3a", 1); sfx("sizzle", 0.35); L.lost++; killP(i); continue; }
      const k = tent[i];
      if (k) {
        const e = ents[k - 1], t = pt[i];
        if (t === LAVA) {
          if (ENEMY[e.t] && e.alive) die(e, "burn");
          else if (FRIEND[e.t] && e.alive) { // a stray drop just scorches; a real pour is fatal
            if (++e.scorch >= 4) die(e, "burn"); else { conv[i] = 1; puff(px[i], py[i], "#555", 1); sfx("sizzle", 0.5); if (e.scorch === 1) floatText(e.x, e.y - e.h - 8, "OUCH!", "#ffb21a"); }
          }
          else if (e.t === "bomb" && !e.fuse && !e.gone) { e.fuse = 0.6; sfx("shoot"); }
          else if (e.t === "crate" && !e.burn) e.burn = 1.4;
          else if (e.t === "fire" && !e.lit && e.wet >= 6) { conv[i] = 1; steam(px[i], py[i]); sfx("sizzle", 0.3); } // a soaked hearth just quenches the lava
          else if (e.t === "fire") { e.embers++; puff(px[i], py[i], "#ffb21a", 1); killP(i); if (e.embers >= 4 && !e.lit) { e.lit = true; sfx("levelup"); floatText(e.x, e.y - 60, "COZY!", "#ffd21a"); } continue; }
        } else if (t === WATER && e.t === "fire") {
          steam(px[i], py[i]); sfx("sizzle", 0.3); killP(i);
          if (e.lit) { if (++e.wet > 5) { e.lit = false; e.embers = 0; e.wet = 0; floatText(e.x, e.y - 60, "PFFT…", "#cfe8ff"); } }
          else { e.embers = Math.max(0, e.embers - 1); if (++e.wet === 6) floatText(e.x, e.y - 60, "SOGGY!", "#cfe8ff"); }
          continue;
        } else if (t === GOLD && e.t === "hero" && e.alive) {
          L.collected++; sparkle(px[i], py[i]); sfx("coin", 0.07); killP(i); continue;
        }
      }
      if (py[i] > WH + 30 || px[i] < -30 || px[i] > WW + 30) { if (pt[i] === GOLD) L.lost++; killP(i); }
    }
    for (const e of ents) { think(e); entPhys(e); drown(e); }
    for (const e of ents) {
      if (e.t === "bomb" && e.fuse > 0 && !e.gone) { e.fuse -= DT; if (e.fuse <= 0) { e.fuse = 0.0001; explode(e); } }
      if (e.t === "crate" && e.burn > 0 && !e.gone) { e.burn -= DT; if (e.burn <= 0) { e.gone = true; puff(e.x, e.y - 13, "#444", 6); } }
    }
    contacts();
    if (L.sched) while (L.sched.length && L.simT >= L.sched[0][1]) pull(L.pins[L.sched.shift()[0]]);
    for (const p of L.pins) if (p.state === 1) { p.t += DT; const k = Math.min(1, p.t / 0.32); p.slide = (p.len + 26) * k * k; if (k >= 1) { p.state = 2; L.cols.splice(L.cols.indexOf(p.col), 1); } }
    L.simT += DT;
    checkPlay(DT);
  }

  // ---------------------------------------------------------------- end of level
  const LOSE = {
    burn: { title: "Barnaby is toast", sub: "Lava and butlers do not mix.", emoji: "🔥" },
    ko: { title: "OOPS!", sub: "The burglar got to him first.", emoji: "😵" },
    kowolf: { title: "OOPS!", sub: "Big bad wolf: 1. Barnaby: 0.", emoji: "🐺" },
    kopirate: { title: "ARRR… FAIL!", sub: "The pirate got there first.", emoji: "🏴‍☠️" },
    soak: { title: "SOAKED!", sub: "Barnaby never learned to swim.", emoji: "💦" },
    boom: { title: "KABOOM!", sub: "Maybe stand further from the bomb.", emoji: "💥" },
    spike: { title: "OUCH!", sub: "Those spikes were not decorative.", emoji: "🤕" },
    squash: { title: "BONK!", sub: "Heads up next time.", emoji: "📦" },
    melt: { title: "FAIL!", sub: "The gold melted in the lava.", emoji: "🫠" },
    stuck: { title: "So close!", sub: "Barnaby is still waiting for his gold…", emoji: "😢" },
    stuck_chest: { title: "So close!", sub: "The treasure is still out of reach.", emoji: "🔒" },
    stuck_lady: { title: "So close!", sub: "She's still waiting for her butler…", emoji: "💔" },
    stuck_cat: { title: "Mew…", sub: "Kitty is still stuck up there.", emoji: "😿" },
    cold: { title: "Brrr… FAIL!", sub: "She's still freezing. Light the fire!", emoji: "🥶" },
    lady: { title: "Noooo!", sub: "Save her first, the gold can wait.", emoji: "💔" },
    cat: { title: "Noooo!", sub: "Poor kitty! Try another order.", emoji: "🙀" }
  };
  function lose(kind, who, by) {
    if (L.state !== "play") return;
    L.state = "ending"; L.endT = 0; L.win = false; L.timeScale = 0.35;
    let key = kind;
    if (kind === "ko" && by) key = by === "wolf" ? "kowolf" : by === "pirate" ? "kopirate" : "ko";
    if (who && who.t === "lady" && kind !== "ko") key = "lady";
    if (who && who.t === "cat") key = "cat";
    if (kind === "stuck" && L.def.goal === "fire") key = "cold";
    else if (kind === "stuck" && L.def.goal !== "gold") key = "stuck_" + L.def.goal;
    L.endKind = key;
    const f = who || L.hero || { x: 160, y: 300, h: 20 };
    L.cam.tz = 1.45; L.cam.tfx = f.x; L.cam.tfy = f.y - (f.h || 20) / 2;
    sfx("hit");
  }
  function win() {
    if (L.state !== "play") return;
    L.state = "ending"; L.endT = 0; L.win = true; L.timeScale = 1;
    const h = L.hero; if (h) { h.mood = "happy"; h.vx = 0; h.walking = false; L.cam.tz = 1.25; L.cam.tfx = h.x; L.cam.tfy = h.y - 30; }
    for (const e of L.ents) if (FRIEND[e.t] && e.alive) e.mood = "happy";
    sfx("levelup"); burst(h ? h.x : 160, h ? h.y - 40 : 250, 10);
  }
  function finish() {
    L.state = "done";
    if (mode === "demo") { onEnd && onEnd(L.win ? "win" : L.endKind); return; }
    if (mode !== "play") return;
    if (L.win) {
      const first = (tries[L.idx] || 1) <= 1, def = L.def;
      let stars;
      if (def.goal === "gold") { const r = L.lost / Math.max(1, L.goldTotal); stars = 1 + (first ? 1 : 0) + (r <= 0.1 ? 1 : 0); }
      else stars = first ? 3 : (tries[L.idx] === 2 ? 2 : 1);
      tries[L.idx] = 0;
      AdKit.levelWon(stars, 20 + L.collected * 2 + (stars === 3 ? 15 : 0));
    } else AdKit.levelLost(LOSE[L.endKind] || LOSE.stuck);
  }
  // real-time beat after the outcome is decided (slow-mo / zoom), then report it
  function checkEnd(dt) {
    if (L.state === "ending") { L.endT += dt; if (L.endT > (L.win ? 1.5 : 1.35)) finish(); }
  }
  // outcome detection: runs once per fixed sim step, so it only depends on sim time
  function checkPlay(dt) {
    if (L.state !== "play" || mode === "menu") return;
    let fast = 0; for (let i = 0; i < np; i++) if (vx[i] * vx[i] + vy[i] * vy[i] > 3600) fast++;
    let moving = L.pins.some(p => p.state === 1);
    let heroWalk = false;
    for (const e of L.ents) if (!e.static && !e.gone && (e.walking || (!e.ground && e.alive) || e.fuse > 0 || e.burn > 0)) { if (e === L.hero && e.walking && e.ground) heroWalk = true; else moving = true; }
    L.quietP = fast <= 3 && !moving ? (L.quietP || 0) + dt : 0;
    // the hero may keep chasing a coin he cannot reach; give him a few seconds, then call it
    L.quiet = L.quietP > 0 && (!heroWalk || L.quietP > 3) ? L.quiet + dt : 0;
    const h = L.hero; if (!h || !h.alive) return;
    const enemyWalking = L.ents.some(e => e.alive && ENEMY[e.t] && e.walking);
    const goal = L.def.goal;
    if (goal === "gold") {
      if (L.collected >= L.need) {
        let hot = false; for (let i = 0; i < np && !hot; i++) if (pt[i] === LAVA && vx[i] * vx[i] + vy[i] * vy[i] > 900) hot = true;
        L.goodT = hot ? 0 : (L.goodT || 0) + dt;
        if ((L.quiet > 0.6 || L.goodT > 4) && !enemyWalking) return win();
      }
      if (L.goldTotal - L.lost < L.need) { L.meltT += dt; if (L.meltT > 1.1) return lose("melt"); }
    }
    if (goal === "fire" && L.goalEnt && L.goalEnt.lit) { L.fireT += dt; if (L.fireT > 1.0 && friendsAlive().length === L.ents.filter(e => FRIEND[e.t]).length) return win(); }
    if (L.pins.every(p => p.state === 2)) { L.allT = (L.allT || 0) + dt; if (L.quiet > 1.8 || L.allT > 25) lose("stuck"); }
  }

  // ---------------------------------------------------------------- fx + sound
  function sfx(name, gap = 0) {
    const now = performance.now() / 1000;
    if (gap && L && L.sfxT[name] && now - L.sfxT[name] < gap) return;
    if (L) L.sfxT[name] = now;
    if (mode === "menu" || mode === "test") return;
    AdKit.sfx[name]();
  }
  function puff(x, y, c, n = 1) { for (let k = 0; k < n; k++) L.fx.push({ k: "puff", x, y, vx: (frng() - 0.5) * 30, vy: -20 - frng() * 30, life: 0, max: 0.9 + frng() * 0.5, c, s: 3 + frng() * 3 }); }
  function steam(x, y) { L.fx.push({ k: "puff", x, y, vx: (frng() - 0.5) * 20, vy: -40 - frng() * 30, life: 0, max: 0.8, c: "#ffffff", s: 4 + frng() * 3 }); }
  function sparkle(x, y) { L.fx.push({ k: "spark", x, y, life: 0, max: 0.5 }); if (frng() < 0.4) floatText(x, y - 6, "+1", "#ffe14a"); }
  function burst(x, y, n) { for (let k = 0; k < n; k++) { const a = frng() * Math.PI * 2; L.fx.push({ k: "star", x, y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90 - 40, life: 0, max: 0.9 }); } }
  function debris(x, y, c, n) { for (let k = 0; k < n; k++) L.fx.push({ k: "chunk", x: x + (frng() - 0.5) * 20, y: y + (frng() - 0.5) * 20, vx: (frng() - 0.5) * 220, vy: -frng() * 200, life: 0, max: 1.2, c, r: frng() * 6 }); }
  function floatText(x, y, text, c) { L.fx.push({ k: "text", x, y, text, c, life: 0, max: 1 }); }
  function updFx(dt) {
    for (let i = L.fx.length - 1; i >= 0; i--) {
      const f = L.fx[i]; f.life += dt;
      if (f.life > f.max) { L.fx.splice(i, 1); continue; }
      if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === "chunk" || f.k === "star") f.vy += (f.k === "chunk" ? 600 : 200) * dt; }
      if (f.k === "text") f.y -= 22 * dt;
    }
    for (const e of L.ents) if (e.dead === "burn" || e.dead === "boom") { if (frng() < dt * 5) puff(e.x + (frng() - 0.5) * 8, e.y - e.h, "#666", 1); }
  }

  // ---------------------------------------------------------------- canvas + layout
  const cv = document.createElement("canvas"), g = cv.getContext("2d");
  const bg = document.createElement("canvas"), bgc = bg.getContext("2d");
  const probe = document.createElement("div"); probe.id = "pp-safe"; document.body.appendChild(probe);
  let W = 360, H = 640, dpr = 1, S = 1, OX = 0, OY = 0;
  function layout() {
    const sz = AdKit.size; W = sz.w; H = sz.h; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); bg.width = cv.width; bg.height = cv.height;
    const safe = probe.getBoundingClientRect().top - AdKit.stage.getBoundingClientRect().top;
    const hud = W * 0.15 + Math.max(0, Math.min(60, safe || 0)) + 6;
    const avail = H - hud - 8;
    S = Math.min(W / WW, avail / (WH + 20));
    OX = (W - WW * S) / 2; OY = hud + Math.max(0, (avail - (WH + 20) * S) / 2) + 20 * S;
  }
  const wx = (x, y) => [OX + x * S, OY + y * S];
  function renderBg() {
    if (!L) return;
    const ch = L.def.ch || 0;
    bgc.setTransform(dpr, 0, 0, dpr, 0, 0);
    A.backdrop(bgc, W, H, wx, ch, 0);
    bgc.setTransform(dpr * S, 0, 0, dpr * S, dpr * OX, dpr * OY);
    if (ch !== 2) A.topper(bgc, ch, 0);
    A.tower(bgc, L.def, ch, L.walls, L.ramps, L.free);
  }
  AdKit.onResize(() => { if (L) { layout(); renderBg(); positionHint(); } if (window.PinsRescue) PinsRescue.resize(); });

  // ---------------------------------------------------------------- render
  function batch(t, rad, col) {
    g.beginPath(); for (let i = 0; i < np; i++) if (pt[i] === t) { g.moveTo(px[i] + rad, py[i]); g.arc(px[i], py[i], rad, 0, 6.2832); }
    g.fillStyle = col; g.fill();
  }
  function render() {
    const c = L.cam, T = L.t;
    c.z += (c.tz - c.z) * 0.08; c.fx += (c.tfx - c.fx) * 0.08; c.fy += (c.tfy - c.fy) * 0.08;
    const shx = L.shake ? (frng() - 0.5) * L.shake : 0, shy = L.shake ? (frng() - 0.5) * L.shake : 0;
    const Fx = OX + c.fx * S, Fy = OY + c.fy * S;
    // screen transform: q -> (q - F) * z + F'  where F' pulls the focus toward the stage centre as we zoom
    const k = (c.z - 1) / 0.45;
    let Tx = Fx + (W / 2 - Fx) * Math.min(1, k) * 0.6 + shx, Ty = Fy + (H * 0.45 - Fy) * Math.min(1, k) * 0.6 + shy;
    Tx = Math.min(Fx * c.z, Math.max(W - (W - Fx) * c.z, Tx)); Ty = Math.min(Fy * c.z, Math.max(H - (H - Fy) * c.z, Ty));
    g.setTransform(dpr * c.z, 0, 0, dpr * c.z, dpr * (Tx - Fx * c.z), dpr * (Ty - Fy * c.z));
    g.drawImage(bg, 0, 0, W, H);
    const z = c.z, ex = Tx - Fx * z, ey = Ty - Fy * z;
    g.setTransform(dpr * S * z, 0, 0, dpr * S * z, dpr * (ex + OX * z), dpr * (ey + OY * z));
    if ((L.def.ch || 0) === 2) A.topper(g, 2, T);
    // breakable walls
    for (const w of L.br) if (w.alive) {
      g.fillStyle = "#8a6a52"; g.fillRect(w.x, w.y, w.w, w.h);
      g.strokeStyle = "#5a4030"; g.lineWidth = 1; for (let y = w.y + 5; y < w.y + w.h; y += 6) { g.beginPath(); g.moveTo(w.x, y); g.lineTo(w.x + w.w, y); g.stroke(); }
      g.strokeStyle = "#2a1a10"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(w.x + w.w * 0.3, w.y); g.lineTo(w.x + w.w * 0.6, w.y + w.h * 0.4); g.lineTo(w.x + w.w * 0.35, w.y + w.h * 0.7); g.lineTo(w.x + w.w * 0.6, w.y + w.h); g.stroke();
      g.lineWidth = 1.6; g.strokeStyle = A.OL; g.strokeRect(w.x, w.y, w.w, w.h);
    }
    for (const e of L.ents) if (!e.gone && (e.t === "spikes" || e.t === "fire" || e.t === "chest")) A.entity(g, e, T);
    for (const e of L.ents) if (!e.gone && !(e.t === "spikes" || e.t === "fire" || e.t === "chest")) A.entity(g, e, T + e.seed);
    // particles
    batch(STONE, R * 1.5, "#3f4250"); batch(STONE, R * 1.12, "#8b8e9c");
    g.globalCompositeOperation = "lighter"; batch(LAVA, R * 2.6, "rgba(255,90,10,.09)"); g.globalCompositeOperation = "source-over";
    batch(LAVA, R * 1.6, "#b8290c"); batch(LAVA, R * 1.22, "#ff7417");
    g.beginPath(); for (let i = 0; i < np; i++) if (pt[i] === LAVA && seedA[i] < 0.45) { const r = R * (0.45 + 0.25 * Math.sin(T * 5 + seedA[i] * 30)); g.moveTo(px[i] + r, py[i]); g.arc(px[i], py[i], r, 0, 6.2832); } g.fillStyle = "#ffd447"; g.fill();
    batch(WATER, R * 1.62, "#1c5fc4"); batch(WATER, R * 1.25, "#3d9bff");
    g.beginPath(); for (let i = 0; i < np; i++) if (pt[i] === WATER && seedA[i] < 0.2) { g.moveTo(px[i] + 1.4, py[i] - 1); g.arc(px[i] - 0.5, py[i] - 1, 1.4, 0, 6.2832); } g.fillStyle = "rgba(220,240,255,.75)"; g.fill();
    batch(GOLD, R * 1.18, "#a86400"); batch(GOLD, R * 0.95, "#ffcc1a");
    g.beginPath(); for (let i = 0; i < np; i++) if (pt[i] === GOLD) { g.moveTo(px[i] - 0.6 + 1.1, py[i] - 1.2); g.arc(px[i] - 0.6, py[i] - 1.2, 1.1, 0, 6.2832); } g.fillStyle = "#fff7c0"; g.fill();
    // pins
    for (const p of L.pins) drawPin(p, T);
    // fx
    for (const f of L.fx) drawFx(f);
    if (L.state === "ending" && !L.win) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = `rgba(120,0,0,${Math.min(0.25, L.endT * 0.3)})`; g.fillRect(0, 0, W, H); }
    L.shake *= 0.86; if (L.shake < 0.3) L.shake = 0;
  }
  function drawPin(p, T) {
    if (p.state === 2) { p.alpha -= 0.06; if (p.alpha <= 0) return; }
    const s = p.slide, ax = p.ax + p.dx * s, ay = p.ay + p.dy * s, bx = p.bx + p.dx * s, by = p.by + p.dy * s;
    const hx = bx + p.dx * 8.5, hy = by + p.dy * 8.5;
    g.globalAlpha = Math.max(0, p.alpha);
    g.lineCap = "round";
    g.strokeStyle = A.OL; g.lineWidth = 10.5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    g.strokeStyle = "#cfd8e6"; g.lineWidth = 7.4; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    g.strokeStyle = "#8d99ad"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(ax - p.dy * 2, ay + p.dx * 2); g.lineTo(bx - p.dy * 2, by + p.dx * 2); g.stroke();
    g.strokeStyle = "#ffffff"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ax + p.dy * 1.6, ay - p.dx * 1.6); g.lineTo(bx + p.dy * 1.6, by - p.dx * 1.6); g.stroke();
    const glow = p.state === 0 ? 0.5 + 0.5 * Math.sin(T * 4 + p.i) : 0;
    g.beginPath(); g.arc(hx, hy, 7.2, 0, 6.2832); g.strokeStyle = A.OL; g.lineWidth = 6.8; g.stroke();
    g.strokeStyle = glow ? `rgb(255,${150 + glow * 50 | 0},${30 + glow * 40 | 0})` : "#ff9f1a"; g.lineWidth = 4.2; g.stroke();
    g.beginPath(); g.arc(hx, hy, 7.2, -2.6, -1.4); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.4; g.stroke();
    g.globalAlpha = 1;
  }
  function drawFx(f) {
    const k = f.life / f.max;
    if (f.k === "puff") { g.globalAlpha = (1 - k) * 0.7; A.circ(g, f.x, f.y, f.s * (1 + k * 1.5)); g.fillStyle = f.c; g.fill(); g.globalAlpha = 1; }
    else if (f.k === "spark") { g.globalAlpha = 1 - k; A.star(g, f.x, f.y - k * 8, 3 + k * 3, "#fff3a0"); g.globalAlpha = 1; }
    else if (f.k === "star") { g.globalAlpha = 1 - k; A.star(g, f.x, f.y, 3.4, "#ffd21a"); g.globalAlpha = 1; }
    else if (f.k === "chunk") { g.save(); g.translate(f.x, f.y); g.rotate(f.r + k * 8); g.fillStyle = f.c; g.fillRect(-3, -2, 6, 4); g.restore(); }
    else if (f.k === "ring") { g.globalAlpha = 1 - k; A.circ(g, f.x, f.y, 10 + k * 80); g.lineWidth = 6 * (1 - k) + 1; g.strokeStyle = "#ffd447"; g.stroke(); A.circ(g, f.x, f.y, 30 * (1 - k)); g.fillStyle = "#fff6c0"; g.fill(); g.globalAlpha = 1; }
    else if (f.k === "flash") { g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = `rgba(255,240,200,${0.7 * (1 - k)})`; g.fillRect(0, 0, W, H); g.restore(); }
    else if (f.k === "text") {
      g.globalAlpha = Math.min(1, (1 - k) * 2); g.font = "900 11px 'Arial Rounded MT Bold','Trebuchet MS',sans-serif"; g.textAlign = "center";
      g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeText(f.text, f.x, f.y); g.fillStyle = f.c; g.fillText(f.text, f.x, f.y); g.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- loop
  let acc = 0, fpsN = 0; const perf = { sim: 0, ren: 0 };
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; fpsN++;
    if (!(mode === "play" && AdKit.paused)) {
      const sdt = dt * L.timeScale;
      acc += sdt * SPEED;
      let n = 0; const cap = 4 * SPEED;
      const t0 = performance.now();
      while (acc >= DT && n < cap) { step(); acc -= DT; n++; }
      perf.sim += performance.now() - t0;
      if (n >= cap) acc = 0;
      L.t += dt; updFx(sdt); checkEnd(dt);
    }
    const t1 = performance.now(); render(); perf.ren += performance.now() - t1;
  }
  function run() { cancelAnimationFrame(raf); last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); }
  function stopAll() {
    cancelAnimationFrame(raf); raf = 0; hideHint();
    if (window.PinsRescue) PinsRescue.stop();
    const v = AdKit.view; v.querySelectorAll(".pp-pick").forEach(e => e.remove());
  }

  // ---------------------------------------------------------------- input
  let drag = null;
  function toWorld(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - OX) / S, (e.clientY - r.top - OY) / S]; }
  function pinAt(x, y) {
    let best = null, bd = 17;
    for (const p of L.pins) {
      if (p.state !== 0) continue;
      const hx = p.bx + p.dx * 9, hy = p.by + p.dy * 9, ex = hx - p.ax, ey = hy - p.ay, l2 = ex * ex + ey * ey;
      let t = ((x - p.ax) * ex + (y - p.ay) * ey) / l2; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - p.ax - ex * t, y - p.ay - ey * t);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function pull(p) {
    if (!L || L.state !== "play" || !p || p.state !== 0) return false;
    p.state = 1; p.t = 0; L.pulls++; (L.log || (L.log = [])).push([p.i, +L.simT.toFixed(3)]);
    sfx("whoosh"); AdKit.sfx.tone(1400, 0.08, "triangle", 0.08, -600);
    if (mode === "play") advanceHint(p);
    return true;
  }
  cv.addEventListener("pointerdown", e => {
    if (mode !== "play" || !L || L.state !== "play" || AdKit.paused) return;
    const [x, y] = toWorld(e), p = pinAt(x, y);
    if (p) { drag = { p, x, y, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
  });
  cv.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const [x, y] = toWorld(e), dx = x - drag.x, dy = y - drag.y;
    if (dx * drag.p.dx + dy * drag.p.dy > 9) { pull(drag.p); drag = null; }
  });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const [x, y] = toWorld(e); if (Math.hypot(x - drag.x, y - drag.y) < 14) pull(drag.p);
    drag = null;
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", () => drag = null);

  // tutorial hand on the first two levels
  let hint = null, hintPin = null;
  function solPins(def) { return (def.sol || []).map(s => Array.isArray(s) ? s[0] : s); }
  function showHint() {
    hideHint();
    const seq = solPins(L.def), i = seq.find(k => L.pins[k] && L.pins[k].state === 0);
    if (i === undefined) return;
    hintPin = L.pins[i]; const [x, y] = handlePos(hintPin);
    hint = AdKit.hand(x, y);
  }
  function handlePos(p) { return wx(p.bx + p.dx * 8.5, p.by + p.dy * 8.5); }
  function positionHint() { if (hint && hintPin) { const [x, y] = handlePos(hintPin); hint.el.style.left = x + "px"; hint.el.style.top = y + "px"; } }
  function hideHint() { if (hint) hint.remove(); hint = null; hintPin = null; }
  function advanceHint(p) { if (!hint) return; hideHint(); if (L.idx <= 1) setTimeout(() => { if (L && L.state === "play" && mode === "play") showHint(); }, 900); }

  // ---------------------------------------------------------------- public start / demo
  function mount() { const v = AdKit.view; if (cv.parentNode !== v) { v.innerHTML = ""; v.appendChild(cv); } }
  function startLevel(n) {
    stopAll(); mount();
    tries[n] = (tries[n] || 0) + 1;
    const def = LV[n];
    if (def.rescue !== undefined) { L = null; return PinsRescue.start(def.rescue, { tries: tries[n], level: n, done: (ok, info) => { if (ok) { tries[n] = 0; AdKit.levelWon(info.stars, info.coins); } else AdKit.levelLost(info); } }); }
    build(def, n, "play"); run();
    if (n <= 1) setTimeout(() => { if (L && L.idx === n && mode === "play" && L.pulls === 0) showHint(); }, 1400);
  }
  async function demo(ak) {
    stopAll(); mount();
    const def = LV[window.PINS_DEMO];
    const wait = ms => ak.wait(ms);
    // pulls are anchored to sim time, so the ad plays out the same however busy the device is
    const simUntil = async t => { while (ak.alive() && L && L.simT < t) await ak.wait(30); };
    let ended = null; onEnd = k => { ended = k; };
    build(def, window.PINS_DEMO, "demo"); run();
    // the pulls themselves are scheduled in sim time (deterministic); the hand just arrives in time to "press"
    L.sched = [[2, 2.3]];
    const hide = ak.splash("Only <em>2%</em> get this right!");
    await wait(1200); if (!ak.alive()) return;
    let [hx, hy] = handlePos(L.pins[2]);
    const hand = ak.hand(W * 0.5, H * 0.75, false);
    await hand.move(hx, hy, 700); if (!ak.alive()) return hand.remove();
    await simUntil(2.15); await hand.press();
    await hand.move(hx + 40, hy + 10, 400);
    for (let t = 0; t < 40 && !ended && L.state === "play" && ak.alive(); t++) await wait(100);
    await wait(500); if (!ak.alive()) return hand.remove();
    hide(); ak.toast("FAIL!", "#ff3b3b"); AdKit.sfx.fail();
    await wait(1400); if (!ak.alive()) return hand.remove();
    ended = null; build(def, window.PINS_DEMO, "demo");
    const plan = [[0, 1.2], [1, 2.6], [2, 3.8]];
    L.sched = plan.map(x => x.slice());
    const hide2 = ak.splash("Try <em>again?</em>");
    for (const [i, at] of plan) {
      if (!ak.alive()) return hand.remove();
      [hx, hy] = handlePos(L.pins[i]);
      await hand.move(hx, hy, 550); if (!ak.alive()) return hand.remove();
      await simUntil(at - 0.15); await hand.press();
    }
    hide2();
    hand.move(W * 0.8, H * 0.9, 600);
    const good = () => ended === "win" || (L && L.hero && L.hero.alive && L.collected >= Math.min(L.need, 14));
    for (let t = 0; t < 80 && !good() && !ended && ak.alive(); t++) await wait(100);
    if (!ak.alive()) return hand.remove();
    hand.remove(); ak.toast(good() ? "EASY!" : "SO CLOSE!", good() ? "#3ad65a" : "#ffe14a");
    AdKit.confetti(1600);
    await wait(1600);
  }
  function menuBackdrop() {
    stopAll(); mount();
    build(LV[window.PINS_DEMO], window.PINS_DEMO, "menu"); run();
  }
  const levelName = n => RESCUE_AT.includes(n) ? "Rescue!" : n < 11 ? "The Manor" : n < 23 ? "The Garden" : "The Lighthouse";

  // test / debug hook (used by the headless solvability checker)
  window.PinsDebug = {
    get L() { return L; }, get np() { return np; }, pull: i => L && pull(L.pins[i]), get fps() { return fpsN; }, perf: () => perf,
    state: () => L && ({ state: L.state, win: L.win, kind: L.endKind, collected: L.collected, total: L.goldTotal, lost: L.lost, need: L.need, np, pins: L.pins.map(p => p.state), quiet: L.quiet, hero: L.hero && { x: L.hero.x, y: L.hero.y, alive: L.hero.alive, mood: L.hero.mood } }),
    fast: () => { let n = 0, m = 0; for (let i = 0; i < np; i++) { const v = vx[i] * vx[i] + vy[i] * vy[i]; if (v > 1600) n++; if (v > m) m = v; } return [n, Math.sqrt(m) | 0]; },
    why: () => { const e = L.hero, out = []; for (let i = 0; i < np; i++) if (pt[i] === GOLD && py[i] > e.y - 34 && py[i] < e.y + 2) out.push([px[i] | 0, py[i] | 0, Math.hypot(vx[i], vy[i]) | 0, pathClear(e, px[i], true), hazardFree(e, px[i])]); const lava = []; for (let i = 0; i < np; i++) if (pt[i] === LAVA) lava.push([px[i] | 0, py[i] | 0]); const ge = L.goalEnt; return JSON.stringify({ gold: out.slice(0, 8), lava: lava.slice(0, 10), nl: lava.length, goal: ge && [ge.x | 0, ge.y | 0, pathClear(e, ge.x, true), hazardFree(e, ge.x), e.y.toFixed(1)], firstBad: (() => { if (!ge) return null; const d = Math.sign(ge.x - e.x); for (let x = e.x; d > 0 ? x < ge.x : x > ge.x; x += d * 3) if (!pathClear(e, x + d * 3, true)) return x | 0; return null; })() }); },
    // headless, frame-rate independent replay: rebuilds the level and runs fixed steps synchronously.
    // seq = [pin | [pin, msBefore]] (plain pins wait 1600 ms of sim time, like the solve test)
    simulate: (seq, maxT = 40) => {
      if (!L) return null;
      cancelAnimationFrame(raf); hideHint();
      build(L.def, L.idx, "test");
      let t = 0; L.sched = (seq || []).map(s => { const [i, w] = Array.isArray(s) ? s : [s, 1600]; t += w / 1000; return [i, t]; });
      while (L.state === "play" && L.simT < maxT) step();
      let h = 0; for (let i = 0; i < np; i++) h = (h * 31 + Math.round(px[i] * 100) + Math.round(py[i] * 100) * 7 + pt[i]) % 1000000007;
      const r = { win: L.state === "ending" && L.win, state: L.state, kind: L.endKind, t: +L.simT.toFixed(3), collected: L.collected, total: L.goldTotal, lost: L.lost, need: L.need, np, log: L.log || [], hash: h };
      run(); return r;
    },
    counts: () => { const c = [0, 0, 0, 0]; for (let i = 0; i < np; i++) c[pt[i]]++; return c; },
    stress: n => { for (let k = 0; k < n; k++) addP(k % 7 ? 0 : 2, 40 + (k * 37) % 240, 50 + ((k * 53) % 160)); }
  };

  AdKit.init({
    id: "pins", title: "Pull the<em>Pin!</em>", tagline: "Tap a pin. Watch it pour. Save Barnaby.", icon: "📌",
    accent: "#ff9f1a", accent2: "#e2560c", background: "#24183a", levels: LV.length, windowTitle: "Pull the Pin!",
    status: "Tap or swipe a pin to pull it · R restart · P pause",
    barCredit: "Parody of pin-pulling ads (Homescapes / Gardenscapes)",
    credit: "An original parody of the pin-pulling puzzles from mobile game ads (Homescapes / Gardenscapes). Not affiliated with Playrix. All code and art original.",
    levelName, start: startLevel, stop: stopAll, demo, menuBackdrop,
    onPause: p => { if (!p) last = performance.now(); }
  });
})();
