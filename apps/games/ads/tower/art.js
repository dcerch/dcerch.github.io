/* Power Tower: everything drawn in code. Characters are drawn with their feet at (0,0), ~64 units tall at scale 1.
   Original designs: Sir Bram (the knight), slimes, goblins, skeletons, orcs, ogres, dragons, demons, the princess. */
"use strict";
(function () {
  const INK = "#1d1a2b";
  const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';

  const PALETTES = [
    { name: "Castle", sky: ["#4fb4ff", "#a9e3ff", "#e8f8ff"], far: "#8ccf7a", near: "#5daa48", ground: "#4f9a3a", dirt: "#7a5232",
      stone: "#c9c0b2", stone2: "#a99f90", mortar: "#857b6e", inside: "#6b4a35", inside2: "#5a3c2a", floor: "#b07a42", floor2: "#7d5128",
      roof: "#d8483c", roof2: "#a8302a", flag: "#ffcc2e", cloud: "#ffffff", glow: "255,190,90", mist: null },
    { name: "Ice Keep", sky: ["#6f9fe0", "#b9d8ff", "#eef7ff"], far: "#dfeeff", near: "#b8d3f0", ground: "#eaf4ff", dirt: "#9fbcd8",
      stone: "#d3e3f1", stone2: "#adc4da", mortar: "#7f9bb6", inside: "#3d5878", inside2: "#2f4762", floor: "#9cc4e4", floor2: "#5f86ad",
      roof: "#3b7fd4", roof2: "#2a5ea8", flag: "#7fe3ff", cloud: "#ffffff", glow: "150,220,255", mist: "rgba(255,255,255,.25)", snow: true },
    { name: "Volcano Fortress", sky: ["#2a0b10", "#7a1f16", "#e0602a"], far: "#4a1a14", near: "#2d0f0c", ground: "#3a1a12", dirt: "#1f0b08",
      stone: "#76615a", stone2: "#5a4842", mortar: "#3a2c28", inside: "#3a2220", inside2: "#2a1716", floor: "#8a4a26", floor2: "#5a2d16",
      roof: "#3a3236", roof2: "#241f22", flag: "#ff7a1a", cloud: "#5a3a3a", glow: "255,140,50", mist: "rgba(255,90,30,.10)", lava: true },
    { name: "Shadow Spire", sky: ["#0e0920", "#2c1550", "#6a3a8a"], far: "#2a1a44", near: "#1a1030", ground: "#22163a", dirt: "#140c24",
      stone: "#6a6488", stone2: "#524c70", mortar: "#353050", inside: "#251d3a", inside2: "#1b152c", floor: "#5a4878", floor2: "#3a2d52",
      roof: "#7a34b8", roof2: "#55208a", flag: "#c86bff", cloud: "#3a2a5a", glow: "200,120,255", mist: "rgba(160,90,255,.12)", moon: true },
  ];

  // ------------------------------------------------------------------ helpers
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fs(g, fill, lw = 2.4, stroke = INK) { g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = "round"; g.stroke(); } }
  function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
  function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  function shadow(g, w = 22) { ell(g, 0, 0, w, w * 0.22); g.fillStyle = "rgba(0,0,0,.28)"; g.fill(); }
  function eyes(g, x1, x2, y, r = 2.6, col = INK, blink = false) {
    g.fillStyle = col;
    if (blink) { g.fillRect(x1 - r, y - 0.6, r * 2, 1.4); g.fillRect(x2 - r, y - 0.6, r * 2, 1.4); return; }
    circle(g, x1, y, r); g.fill(); circle(g, x2, y, r); g.fill();
    g.fillStyle = "#fff"; circle(g, x1 + r * 0.35, y - r * 0.35, r * 0.38); g.fill(); circle(g, x2 + r * 0.35, y - r * 0.35, r * 0.38); g.fill();
  }
  const blinkAt = (t, seed) => ((t * 0.55 + seed * 0.37) % 4) > 3.85;

  // ------------------------------------------------------------------ brick patterns (cached per palette)
  const patCache = new Map();
  function bricks(g, pal, inside) {
    const key = pal.name + (inside ? "i" : "o");
    if (patCache.has(key)) return patCache.get(key);
    const c = document.createElement("canvas"), W = 64, H = 32; c.width = W * 2; c.height = H * 2;
    const x = c.getContext("2d"); x.scale(2, 2);
    const base = inside ? pal.inside : pal.stone, alt = inside ? pal.inside2 : pal.stone2;
    x.fillStyle = inside ? pal.inside2 : pal.mortar; x.fillRect(0, 0, W, H);
    let seed = inside ? 7 : 3; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let row = 0; row < 2; row++) {
      for (let col = -1; col < 3; col++) {
        const bx = col * 32 + (row ? 16 : 0), by = row * 16;
        x.fillStyle = rnd() < 0.3 ? alt : base;
        rr(x, bx + 1, by + 1, 30, 14, 3); x.fill();
        x.fillStyle = "rgba(255,255,255,.12)"; x.fillRect(bx + 3, by + 2, 26, 2);
        x.fillStyle = "rgba(0,0,0,.12)"; x.fillRect(bx + 3, by + 12, 26, 2);
      }
    }
    const p = g.createPattern(c, "repeat"); p.setTransform && p.setTransform(new DOMMatrix().scale(0.5, 0.5));
    patCache.set(key, p); return p;
  }

  // ------------------------------------------------------------------ sky & scenery (screen space)
  function drawSky(g, w, h, pal, t, horizon) {
    const gr = g.createLinearGradient(0, 0, 0, horizon);
    gr.addColorStop(0, pal.sky[0]); gr.addColorStop(0.6, pal.sky[1]); gr.addColorStop(1, pal.sky[2]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (pal.moon) {
      const mx = w * 0.78, my = h * 0.2, mr = w * 0.09;
      const halo = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3); halo.addColorStop(0, "rgba(255,240,255,.35)"); halo.addColorStop(1, "rgba(255,240,255,0)");
      g.fillStyle = halo; g.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
      circle(g, mx, my, mr); g.fillStyle = "#f4ecff"; g.fill();
      circle(g, mx - mr * 0.3, my - mr * 0.2, mr * 0.18); g.fillStyle = "#d9cdee"; g.fill();
      circle(g, mx + mr * 0.25, my + mr * 0.3, mr * 0.12); g.fill();
      for (let i = 0; i < 40; i++) { const sx = (i * 97.3) % w, sy = (i * 53.7) % (horizon * 0.8); g.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t * 1.3 + i))})`; g.fillRect(sx, sy, 1.6, 1.6); }
    } else if (!pal.lava) {
      const sx = w * 0.18, sy = h * 0.14, sr = w * 0.07;
      const halo = g.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 3); halo.addColorStop(0, "rgba(255,255,220,.6)"); halo.addColorStop(1, "rgba(255,255,220,0)");
      g.fillStyle = halo; g.fillRect(sx - sr * 3, sy - sr * 3, sr * 6, sr * 6);
      circle(g, sx, sy, sr); g.fillStyle = "#fffbe0"; g.fill();
    } else {
      for (let i = 0; i < 30; i++) { // drifting embers
        const ex = (i * 71.7 + t * 12 * (1 + i % 3)) % w, ey = horizon - ((t * 25 * (1 + (i % 4) * 0.4) + i * 61) % horizon);
        g.fillStyle = `rgba(255,${120 + (i % 5) * 20},40,${0.4 + 0.4 * Math.sin(t * 3 + i)})`; g.fillRect(ex, ey, 2, 2);
      }
    }
    // clouds, two parallax layers
    for (let layer = 0; layer < 2; layer++) {
      const n = 4, sp = layer ? 9 : 4, sc = layer ? 1 : 0.7;
      g.fillStyle = pal.cloud; g.globalAlpha = layer ? 0.9 : 0.55;
      for (let i = 0; i < n; i++) {
        const cw = w * 0.32 * sc, x = ((i * w / n * 1.37 + t * sp + layer * 77) % (w + cw * 2)) - cw, y = h * (0.06 + 0.09 * ((i * 7 + layer * 3) % 4)) + layer * h * 0.04;
        cloud(g, x, y, cw);
      }
    }
    g.globalAlpha = 1;
  }
  function cloud(g, x, y, w) {
    g.beginPath(); const r = w / 4.4;
    g.arc(x + r, y, r, Math.PI * 0.5, Math.PI * 1.5); g.arc(x + r * 2.2, y - r * 0.7, r * 1.25, Math.PI, Math.PI * 2);
    g.arc(x + r * 3.5, y - r * 0.2, r * 0.95, Math.PI * 1.3, Math.PI * 0.5); g.closePath(); g.fill();
  }
  function drawHills(g, w, horizon, pal, t) {
    // far layer
    g.fillStyle = pal.far; g.beginPath(); g.moveTo(0, horizon);
    if (pal.lava) {
      [[0.15, 0.32], [0.55, 0.42], [0.9, 0.28]].forEach(([cx, hh]) => { const x = cx * w, top = horizon - hh * w; g.lineTo(x - w * 0.22, horizon); g.lineTo(x - w * 0.04, top); g.lineTo(x + w * 0.04, top); g.lineTo(x + w * 0.22, horizon); });
      g.lineTo(w, horizon); g.closePath(); g.fill();
      [[0.55, 0.42], [0.15, 0.32]].forEach(([cx, hh], i) => { const x = cx * w, top = horizon - hh * w; const gl = g.createRadialGradient(x, top, 1, x, top, w * 0.12); gl.addColorStop(0, `rgba(255,150,40,${0.7 + 0.2 * Math.sin(t * 2 + i)})`); gl.addColorStop(1, "rgba(255,80,20,0)"); g.fillStyle = gl; g.fillRect(x - w * 0.12, top - w * 0.12, w * 0.24, w * 0.24);
        g.fillStyle = "#ff8a1a"; g.beginPath(); g.moveTo(x - w * 0.035, top + 1); g.lineTo(x - w * 0.06, top + w * 0.08); g.lineTo(x - w * 0.02, top + w * 0.05); g.lineTo(x, top + w * 0.11); g.lineTo(x + w * 0.02, top + w * 0.04); g.lineTo(x + w * 0.035, top + 1); g.fill(); });
    } else if (pal.moon) {
      for (let i = 0; i <= 8; i++) { const x = i / 8 * w, hh = (0.12 + 0.1 * ((i * 5) % 3)) * w; g.lineTo(x - w * 0.04, horizon - hh * 0.5); g.lineTo(x, horizon - hh); g.lineTo(x + w * 0.04, horizon - hh * 0.5); }
      g.lineTo(w, horizon); g.closePath(); g.fill();
    } else if (pal.snow) {
      [[0.1, 0.3], [0.38, 0.45], [0.7, 0.36], [0.98, 0.42]].forEach(([cx, hh]) => { const x = cx * w, top = horizon - hh * w; g.lineTo(x - w * 0.2, horizon); g.lineTo(x, top); g.lineTo(x + w * 0.2, horizon); });
      g.lineTo(w, horizon); g.closePath(); g.fill();
      g.fillStyle = "#ffffff"; [[0.1, 0.3], [0.38, 0.45], [0.7, 0.36], [0.98, 0.42]].forEach(([cx, hh]) => { const x = cx * w, top = horizon - hh * w; g.beginPath(); g.moveTo(x, top); g.lineTo(x - w * 0.06, top + w * 0.09); g.lineTo(x - w * 0.02, top + w * 0.07); g.lineTo(x + w * 0.02, top + w * 0.1); g.lineTo(x + w * 0.06, top + w * 0.09); g.closePath(); g.fill(); });
    } else {
      for (let x = 0; x <= w + 10; x += 10) g.lineTo(x, horizon - w * (0.16 + 0.05 * Math.sin(x / w * 7.1) + 0.03 * Math.sin(x / w * 17)));
      g.lineTo(w, horizon); g.closePath(); g.fill();
    }
    // near layer
    g.fillStyle = pal.near; g.beginPath(); g.moveTo(0, horizon);
    for (let x = 0; x <= w + 10; x += 10) g.lineTo(x, horizon - w * (0.07 + 0.035 * Math.sin(x / w * 5.3 + 1) + 0.02 * Math.sin(x / w * 13)));
    g.lineTo(w, horizon); g.closePath(); g.fill();
    if (!pal.lava && !pal.moon && !pal.snow) { // little pine trees
      for (let i = 0; i < 9; i++) { const x = (i * 0.113 + 0.03) * w, y = horizon - w * (0.06 + 0.03 * Math.sin(x / w * 5.3 + 1)); g.fillStyle = "#3f8a34"; g.beginPath(); g.moveTo(x, y - w * 0.07); g.lineTo(x - w * 0.025, y + 2); g.lineTo(x + w * 0.025, y + 2); g.fill(); }
    }
  }
  function drawGround(g, w, h, horizon, pal, t) {
    const gr = g.createLinearGradient(0, horizon, 0, h); gr.addColorStop(0, pal.ground); gr.addColorStop(1, pal.dirt);
    g.fillStyle = gr; g.fillRect(0, horizon, w, h - horizon);
    if (pal.lava) {
      for (let i = 0; i < 6; i++) { const y = horizon + (h - horizon) * (0.3 + i * 0.12), a = 0.35 + 0.25 * Math.sin(t * 2 + i); g.fillStyle = `rgba(255,${100 + i * 10},30,${a})`; g.fillRect(0, y, w, 2 + i * 0.6); }
    } else if (pal.snow) {
      g.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 18; i++) { ell(g, (i * 53.3) % w, horizon + 6 + (i * 17) % Math.max(10, h - horizon - 6), 10, 2.5); g.fill(); }
    } else if (!pal.moon) {
      g.fillStyle = "rgba(255,255,255,.12)"; for (let i = 0; i < 26; i++) { const x = (i * 41.7) % w, y = horizon + 5 + (i * 23) % Math.max(10, h - horizon - 6); g.fillRect(x, y, 2, 5); g.fillRect(x + 3, y + 1, 2, 4); }
    } else {
      g.fillStyle = "rgba(200,140,255,.12)"; for (let i = 0; i < 4; i++) { ell(g, ((i * 0.31 + t * 0.01) % 1.2) * w, horizon + 10 + i * 9, w * 0.25, 6); g.fill(); }
    }
    g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, horizon, w, 3);
  }
  function snowfall(g, w, h, t) {
    g.fillStyle = "rgba(255,255,255,.8)";
    for (let i = 0; i < 50; i++) { const x = (i * 37.1 + Math.sin(t + i) * 12 + t * 8) % w, y = (i * 59.3 + t * (18 + (i % 5) * 6)) % h; circle(g, x, y, 1 + (i % 3) * 0.6); g.fill(); }
  }

  // ------------------------------------------------------------------ castle parts (world space)
  function torch(g, x, y, t, pal, seed = 0) {
    const f = 0.85 + 0.15 * Math.sin(t * 13 + seed * 3) * Math.sin(t * 7.3 + seed);
    const gl = g.createRadialGradient(x, y - 8, 1, x, y - 8, 30 * f); gl.addColorStop(0, `rgba(${pal.glow},.55)`); gl.addColorStop(1, `rgba(${pal.glow},0)`);
    g.fillStyle = gl; g.fillRect(x - 32, y - 40, 64, 64);
    g.fillStyle = "#4a2c18"; g.beginPath(); g.moveTo(x - 3, y - 3); g.lineTo(x + 3, y - 3); g.lineTo(x + 1.5, y + 9); g.lineTo(x - 1.5, y + 9); g.closePath(); fs(g, "#5a3a20", 1.4);
    g.beginPath(); g.moveTo(x, y - 17 * f); g.quadraticCurveTo(x + 6, y - 8, x + 3, y - 3); g.lineTo(x - 3, y - 3); g.quadraticCurveTo(x - 6, y - 8, x, y - 17 * f);
    g.fillStyle = pal.lava ? "#ff7a1a" : pal.moon ? "#c06bff" : pal.snow ? "#6fd3ff" : "#ff9a1a"; g.fill();
    g.beginPath(); g.moveTo(x, y - 11 * f); g.quadraticCurveTo(x + 3, y - 6, x + 1.5, y - 3.5); g.lineTo(x - 1.5, y - 3.5); g.quadraticCurveTo(x - 3, y - 6, x, y - 11 * f);
    g.fillStyle = "#fff3a0"; g.fill();
  }
  function banner(g, x, y, w, h, col, t, seed = 0) {
    const sway = Math.sin(t * 2 + seed) * 2;
    g.fillStyle = "#3a2a1a"; g.fillRect(x - 2, y - 2, w + 4, 3);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + sway, y + h); g.lineTo(x + w / 2 + sway, y + h * 0.8); g.lineTo(x + sway, y + h); g.closePath(); fs(g, col, 1.6);
    g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.moveTo(x + w / 2 + sway * 0.5, y + h * 0.22); g.lineTo(x + w * 0.72 + sway * 0.5, y + h * 0.45); g.lineTo(x + w / 2 + sway * 0.5, y + h * 0.62); g.lineTo(x + w * 0.28 + sway * 0.5, y + h * 0.45); g.closePath(); g.fill();
  }
  function flag(g, x, y, col, t, seed = 0) {
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 26); g.stroke();
    g.beginPath(); g.moveTo(x, y - 26);
    for (let i = 0; i <= 6; i++) g.lineTo(x + i * 4, y - 26 + Math.sin(t * 5 + i * 0.9 + seed) * 2.2);
    for (let i = 6; i >= 0; i--) g.lineTo(x + i * 4, y - 15 + Math.sin(t * 5 + i * 0.9 + seed) * 2.2);
    g.closePath(); fs(g, col, 1.6);
  }

  // ------------------------------------------------------------------ badges
  function badge(g, x, y, text, fill, scale = 1, pop = 0) {
    g.save(); g.translate(x, y); const s = scale * (1 + pop * 0.35); g.scale(s, s);
    g.font = `900 17px ${FONT}`; const tw = Math.max(18, g.measureText(text).width);
    const w = tw + 14, h = 23;
    rr(g, -w / 2, -h / 2 + 2.5, w, h, 9); g.fillStyle = INK; g.fill();
    rr(g, -w / 2, -h / 2, w, h, 9); fs(g, fill, 2.6);
    g.fillStyle = "rgba(255,255,255,.28)"; rr(g, -w / 2 + 3, -h / 2 + 2.5, w - 6, h * 0.36, 6); g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(text, 0, 1.5); g.fillStyle = "#fff"; g.fillText(text, 0, 1.5);
    g.restore();
  }

  // ------------------------------------------------------------------ Sir Bram
  // o: { t, pose: idle|lunge|hurt|ko|cheer|walk, shield, keys, flash }
  function hero(g, x, y, s, dir, o = {}) {
    const t = o.t || 0, pose = o.pose || "idle";
    g.save(); g.translate(x, y);
    if (pose === "ko") {
      g.save(); g.scale(s, s); shadow(g, 26); g.restore();
      g.translate(0, -6 * s); g.rotate(-Math.PI / 2 * dir);
    } else { g.save(); g.scale(s, s); shadow(g, 20); g.restore(); }
    g.scale(dir * s, s);
    const bob = pose === "idle" ? Math.sin(t * 3.2) * 1.3 : pose === "cheer" ? -Math.abs(Math.sin(t * 9)) * 6 : 0;
    const step = pose === "walk" ? Math.sin(t * 18) * 4 : 0;
    // legs
    g.beginPath(); rr(g, -10 + step * 0.3, -14, 8, 14, 3); fs(g, "#5a6a82", 2);
    g.beginPath(); rr(g, 2 - step * 0.3, -14, 8, 14, 3); fs(g, "#5a6a82", 2);
    rr(g, -12 + step * 0.3, -5, 11, 6, 3); fs(g, "#4a2c18", 2); rr(g, 1 - step * 0.3, -5, 11, 6, 3); fs(g, "#4a2c18", 2);
    g.translate(0, bob);
    // cape
    g.beginPath(); g.moveTo(-10, -36); g.quadraticCurveTo(-22 - Math.sin(t * 4) * 2, -18, -17, -10); g.lineTo(-6, -12); g.closePath(); fs(g, "#c8283a", 2);
    // body (armour + tabard)
    rr(g, -13, -38, 26, 27, 8); fs(g, "#cfd8e6", 2.4);
    g.beginPath(); g.moveTo(-9, -36); g.lineTo(9, -36); g.lineTo(8, -12); g.lineTo(0, -9); g.lineTo(-8, -12); g.closePath(); fs(g, "#2f6fe0", 2);
    g.fillStyle = "#ffd23a"; g.fillRect(-1.6, -32, 3.2, 17); g.fillRect(-6, -27, 12, 3.2);
    rr(g, -13, -16, 26, 5, 2); fs(g, "#6b4426", 1.8); g.fillStyle = "#ffd23a"; g.fillRect(-2.5, -15.5, 5, 4);
    // shield arm (back)
    if (o.shield) { g.beginPath(); g.moveTo(-20, -34); g.lineTo(-6, -34); g.lineTo(-6, -22); g.quadraticCurveTo(-13, -12, -13, -12); g.quadraticCurveTo(-20, -16, -20, -22); g.closePath(); fs(g, "#3a8dff", 2); g.fillStyle = "#ffd23a"; circle(g, -13, -26, 2.6); g.fill(); }
    // sword arm
    const sw = pose === "lunge" ? -0.2 : pose === "cheer" ? -2.2 : pose === "hurt" ? 0.9 : 0.35 + Math.sin(t * 3.2) * 0.05;
    g.save(); g.translate(10, -28); g.rotate(sw);
    rr(g, -3, -3, 13, 7, 3.5); fs(g, "#cfd8e6", 2);
    g.translate(12, 0); g.rotate(-1.25);
    g.beginPath(); g.moveTo(-2.2, -4); g.lineTo(2.2, -4); g.lineTo(2.2, -30); g.lineTo(0, -35); g.lineTo(-2.2, -30); g.closePath(); fs(g, "#eef3fa", 2);
    g.fillStyle = "rgba(120,140,170,.6)"; g.fillRect(-0.5, -30, 1, 25);
    rr(g, -7, -5, 14, 4, 2); fs(g, "#ffd23a", 1.8); rr(g, -2, -1, 4, 7, 2); fs(g, "#6b4426", 1.6);
    g.restore();
    // head / helmet
    g.save(); g.translate(0, -48);
    g.beginPath(); g.moveTo(-3, -15); g.quadraticCurveTo(10, -30 + Math.sin(t * 3) * 1.5, 18, -16); g.quadraticCurveTo(8, -20, 3, -13); g.closePath(); fs(g, "#2f6fe0", 2);
    circle(g, 0, 0, 15.5); fs(g, "#dfe6f1", 2.6);
    g.fillStyle = "rgba(255,255,255,.7)"; ell(g, -6, -7, 4.5, 3); g.fill();
    rr(g, -12, -3.5, 24, 9, 4); fs(g, "#2a2f45", 2);
    if (pose === "ko") { g.strokeStyle = "#fff"; g.lineWidth = 1.6; [[-5, 1], [5, 1]].forEach(([ex, ey]) => { g.beginPath(); g.moveTo(ex - 2.5, ey - 2.5); g.lineTo(ex + 2.5, ey + 2.5); g.moveTo(ex + 2.5, ey - 2.5); g.lineTo(ex - 2.5, ey + 2.5); g.stroke(); }); }
    else if (blinkAt(t, 1) && pose === "idle") { g.fillStyle = "#9fe6ff"; g.fillRect(-7, 0.4, 4, 1.2); g.fillRect(3, 0.4, 4, 1.2); }
    else { g.fillStyle = "#9fe6ff"; circle(g, -4.5, 1, 2.3); g.fill(); circle(g, 5.5, 1, 2.3); g.fill(); }
    g.fillStyle = "#b9c3d4"; g.fillRect(-1, -15, 2, 10);
    g.restore();
    if (o.flash) { g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(255,255,255,${o.flash})`; g.fillRect(-30, -80, 60, 82); g.globalCompositeOperation = "source-over"; }
    g.restore();
  }

  // ------------------------------------------------------------------ monsters
  const KINDS = [
    { k: "slime", max: 10 }, { k: "goblin", max: 25 }, { k: "skeleton", max: 60 }, { k: "orc", max: 150 },
    { k: "ogre", max: 400 }, { k: "dragon", max: 1500 }, { k: "demon", max: Infinity }];
  function enemyKind(v) { return KINDS.find(k => v < k.max).k; }
  function enemyHeight(kind, boss) { return ({ slime: 30, goblin: 46, skeleton: 56, orc: 62, ogre: 66, dragon: 64, demon: 70 })[kind] * (boss ? 1.18 : 1); }
  // o: { t, seed, pose: idle|hit|attack, flash, boss }
  function enemy(g, kind, x, y, s, dir, o = {}) {
    const t = (o.t || 0) + (o.seed || 0) * 0.7, pose = o.pose || "idle", bl = blinkAt(t, o.seed || 0);
    g.save(); g.translate(x, y); g.scale(s, s); shadow(g, kind === "slime" ? 18 : 22); g.scale(dir, 1);
    if (pose === "hit") g.translate(-4, 0);
    if (pose === "attack") g.translate(6, 0);
    const bob = Math.sin(t * 3) * 1.5;
    switch (kind) {
      case "slime": {
        const sq = 1 + Math.sin(t * 5) * 0.06;
        g.save(); g.scale(1 / sq, sq);
        g.beginPath(); g.moveTo(-19, 0); g.quadraticCurveTo(-21, -26, 0, -29); g.quadraticCurveTo(21, -26, 19, 0); g.closePath(); fs(g, "#7ddc4a", 2.6);
        g.fillStyle = "rgba(255,255,255,.55)"; ell(g, -8, -20, 5, 3); g.fill();
        eyes(g, -6, 6, -14, 3, INK, bl);
        g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.arc(0, -9, 3.5, 0.2, Math.PI - 0.2); g.stroke();
        g.restore(); break;
      }
      case "goblin": {
        g.translate(0, bob * 0.5);
        rr(g, -8, -12, 6, 12, 2); fs(g, "#5a8a2a", 2); rr(g, 2, -12, 6, 12, 2); fs(g, "#5a8a2a", 2);
        rr(g, -11, -27, 22, 18, 7); fs(g, "#8a5a2a", 2.2);
        g.save(); g.translate(12, -20); g.rotate(pose === "attack" ? -0.4 : 0.3 + Math.sin(t * 3) * 0.1);
        g.beginPath(); g.moveTo(0, -2); g.lineTo(3, -18); g.lineTo(6, -2); g.closePath(); fs(g, "#cfd8e6", 1.8); g.fillStyle = "#4a2c18"; g.fillRect(1, -2, 4, 6); g.restore();
        g.beginPath(); g.moveTo(-12, -38); g.lineTo(-26, -44); g.lineTo(-13, -30); g.closePath(); fs(g, "#79c03a", 2);
        g.beginPath(); g.moveTo(12, -38); g.lineTo(26, -44); g.lineTo(13, -30); g.closePath(); fs(g, "#79c03a", 2);
        circle(g, 0, -36, 13); fs(g, "#86cf43", 2.4);
        g.fillStyle = "#fff4a0"; circle(g, -5, -38, 3.6); g.fill(); circle(g, 5, -38, 3.6); g.fill();
        eyes(g, -5, 5, -38, 2, INK, bl);
        g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-5, -30); g.quadraticCurveTo(0, -27, 5, -30); g.stroke();
        g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-3, -29.4); g.lineTo(-1.5, -26.5); g.lineTo(0, -29); g.fill();
        break;
      }
      case "skeleton": {
        g.translate(0, bob * 0.5); g.strokeStyle = INK;
        [[-6, 0], [6, 0]].forEach(([lx]) => { rr(g, lx - 2.5, -16, 5, 16, 2.5); fs(g, "#f1ede0", 1.8); });
        rr(g, -11, -36, 22, 21, 6); fs(g, "#f1ede0", 2.2);
        g.strokeStyle = "#b9b3a0"; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-7, -31 + i * 5); g.lineTo(7, -31 + i * 5); g.stroke(); }
        g.save(); g.translate(11, -28); g.rotate(pose === "attack" ? -0.5 : 0.2 + Math.sin(t * 3) * 0.08);
        rr(g, -2, -2, 11, 5, 2.5); fs(g, "#f1ede0", 1.6);
        g.translate(10, 0); g.rotate(-1.2); g.beginPath(); g.moveTo(-2, 0); g.lineTo(2, 0); g.lineTo(2.5, -26); g.lineTo(0, -29); g.lineTo(-1.5, -26); g.closePath(); fs(g, "#b07a42", 1.6);
        rr(g, -5, -1, 10, 3, 1.5); fs(g, "#6b4426", 1.4); g.restore();
        circle(g, 0, -47, 13); fs(g, "#f7f3e6", 2.4); rr(g, -7, -39, 14, 8, 3); fs(g, "#f7f3e6", 2);
        g.fillStyle = INK; ell(g, -5, -48, 3.8, 4.2); g.fill(); ell(g, 5, -48, 3.8, 4.2); g.fill();
        g.fillStyle = "#ff5a3a"; circle(g, -5, -47.5, 1.3 + 0.4 * Math.sin(t * 6)); g.fill(); circle(g, 5, -47.5, 1.3 + 0.4 * Math.sin(t * 6)); g.fill();
        g.strokeStyle = INK; g.lineWidth = 1.2; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 3.5, -39); g.lineTo(i * 3.5, -33); g.stroke(); }
        break;
      }
      case "orc": {
        g.translate(0, bob * 0.6);
        rr(g, -12, -14, 9, 14, 3); fs(g, "#5a4a3a", 2); rr(g, 3, -14, 9, 14, 3); fs(g, "#5a4a3a", 2);
        rr(g, -17, -40, 34, 29, 10); fs(g, "#5f9a4a", 2.6);
        rr(g, -17, -22, 34, 9, 3); fs(g, "#6b4426", 2);
        g.save(); g.translate(15, -30); g.rotate(pose === "attack" ? -0.6 : 0.15 + Math.sin(t * 3) * 0.08);
        g.fillStyle = "#6b4426"; rr(g, -2, -30, 5, 36, 2); fs(g, "#7a5232", 1.8);
        g.beginPath(); g.moveTo(3, -30); g.quadraticCurveTo(18, -26, 15, -12); g.lineTo(3, -16); g.closePath(); fs(g, "#cfd8e6", 2); g.restore();
        circle(g, 0, -48, 15); fs(g, "#6fb257", 2.6);
        g.beginPath(); g.moveTo(-12, -55); g.lineTo(-2, -52); g.moveTo(12, -55); g.lineTo(2, -52); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();
        g.fillStyle = "#ffef7a"; circle(g, -6, -48, 3.4); g.fill(); circle(g, 6, -48, 3.4); g.fill();
        eyes(g, -6, 6, -48, 1.8, INK, bl);
        rr(g, -9, -42, 18, 7, 3); fs(g, "#4e8a3c", 1.8);
        g.beginPath(); g.moveTo(-6, -40); g.lineTo(-5, -47); g.lineTo(-3, -40); g.closePath(); fs(g, "#fff", 1.4);
        g.beginPath(); g.moveTo(6, -40); g.lineTo(5, -47); g.lineTo(3, -40); g.closePath(); fs(g, "#fff", 1.4);
        break;
      }
      case "ogre": {
        g.translate(0, bob * 0.6);
        rr(g, -14, -15, 11, 15, 4); fs(g, "#6a5aa0", 2); rr(g, 3, -15, 11, 15, 4); fs(g, "#6a5aa0", 2);
        ell(g, 0, -34, 21, 22); fs(g, "#8a7ad0", 2.6);
        ell(g, 0, -28, 13, 12); g.fillStyle = "#a89ae0"; g.fill();
        rr(g, -19, -20, 38, 8, 3); fs(g, "#7a5232", 2);
        g.save(); g.translate(17, -32); g.rotate(pose === "attack" ? -0.7 : 0.25 + Math.sin(t * 3) * 0.08);
        g.beginPath(); g.moveTo(-3, 4); g.lineTo(3, 4); g.lineTo(7, -30); g.quadraticCurveTo(0, -36, -6, -30); g.closePath(); fs(g, "#8a5a2a", 2);
        g.fillStyle = "#cfd8e6"; [[-3, -26], [4, -22], [0, -14]].forEach(([a, b]) => { circle(g, a, b, 1.8); g.fill(); }); g.restore();
        circle(g, 0, -58, 12); fs(g, "#8a7ad0", 2.4);
        g.fillStyle = "#fff"; circle(g, -4.5, -60, 3.4); g.fill(); circle(g, 4.5, -60, 3.4); g.fill(); eyes(g, -4.5, 4.5, -60, 1.8, INK, bl);
        g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -52); g.lineTo(6, -52); g.stroke();
        g.fillStyle = "#fff"; g.fillRect(-5, -52, 2.4, 3); g.fillRect(2.6, -52, 2.4, 3);
        break;
      }
      case "dragon": {
        const flap = Math.sin(t * 5) * 0.25;
        g.save(); g.translate(-8, -36); g.rotate(-0.5 + flap);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -22); g.lineTo(-24, -6); g.lineTo(-32, 2); g.lineTo(-18, 6); g.closePath(); fs(g, "#ff8a5a", 2.2); g.restore();
        g.beginPath(); g.moveTo(-12, -10); g.quadraticCurveTo(-30, -4, -32, -18); g.lineTo(-26, -14); g.quadraticCurveTo(-24, -10, -12, -16); fs(g, "#e2402c", 2);
        rr(g, -12, -12, 9, 12, 3); fs(g, "#c22e22", 2); rr(g, 3, -12, 9, 12, 3); fs(g, "#c22e22", 2);
        ell(g, 0, -26, 16, 18); fs(g, "#e2402c", 2.6);
        ell(g, 3, -22, 9, 12); g.fillStyle = "#ffcf6a"; g.fill();
        g.save(); g.translate(4, -46 + bob);
        g.beginPath(); g.moveTo(-6, -8); g.lineTo(-12, -20); g.lineTo(-2, -11); g.closePath(); fs(g, "#ffe9a0", 1.8);
        g.beginPath(); g.moveTo(4, -9); g.lineTo(6, -22); g.lineTo(9, -9); g.closePath(); fs(g, "#ffe9a0", 1.8);
        ell(g, 2, 0, 13, 11); fs(g, "#e2402c", 2.4); rr(g, 6, -2, 15, 10, 5); fs(g, "#e2402c", 2.2);
        g.fillStyle = INK; circle(g, 17, 1, 1.2); g.fill();
        g.fillStyle = "#fff36a"; circle(g, 4, -3, 3.6); g.fill(); g.fillStyle = INK; g.fillRect(4, -6, 1.8, 6);
        if (pose === "attack") { g.fillStyle = "#ffb02a"; g.beginPath(); g.moveTo(21, 3); g.lineTo(40, -6); g.lineTo(36, 3); g.lineTo(42, 10); g.closePath(); g.fill(); }
        g.restore();
        break;
      }
      case "demon": {
        g.translate(0, bob * 0.6);
        const fl = Math.sin(t * 9) * 2;
        g.fillStyle = "rgba(255,90,30,.35)"; ell(g, 0, -30, 26 + fl, 34); g.fill();
        g.beginPath(); g.moveTo(-14, -28); g.lineTo(-40, -48 + fl); g.lineTo(-30, -30); g.lineTo(-38, -22); g.lineTo(-16, -18); g.closePath(); fs(g, "#5a1020", 2.2);
        g.beginPath(); g.moveTo(14, -28); g.lineTo(40, -48 - fl); g.lineTo(30, -30); g.lineTo(38, -22); g.lineTo(16, -18); g.closePath(); fs(g, "#5a1020", 2.2);
        rr(g, -12, -15, 9, 15, 3); fs(g, "#5a1020", 2); rr(g, 3, -15, 9, 15, 3); fs(g, "#5a1020", 2);
        rr(g, -16, -42, 32, 30, 10); fs(g, "#b0182c", 2.6);
        g.save(); g.translate(16, -30); g.rotate(pose === "attack" ? -0.6 : 0.2);
        g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.moveTo(0, 4); g.lineTo(0, -36); g.stroke();
        g.strokeStyle = "#ffcf3a"; g.lineWidth = 2.4; g.stroke();
        g.beginPath(); g.moveTo(-6, -32); g.lineTo(-6, -42); g.moveTo(0, -34); g.lineTo(0, -46); g.moveTo(6, -32); g.lineTo(6, -42); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.strokeStyle = "#ffcf3a"; g.lineWidth = 2; g.stroke();
        g.restore();
        circle(g, 0, -54, 14); fs(g, "#c81e34", 2.6);
        g.beginPath(); g.moveTo(-9, -63); g.quadraticCurveTo(-20, -70, -16, -82); g.quadraticCurveTo(-12, -72, -4, -67); g.closePath(); fs(g, "#2a1018", 2);
        g.beginPath(); g.moveTo(9, -63); g.quadraticCurveTo(20, -70, 16, -82); g.quadraticCurveTo(12, -72, 4, -67); g.closePath(); fs(g, "#2a1018", 2);
        g.fillStyle = "#ffe14a"; g.beginPath(); g.moveTo(-10, -57); g.lineTo(-2, -55); g.lineTo(-4, -51); g.closePath(); g.fill(); g.beginPath(); g.moveTo(10, -57); g.lineTo(2, -55); g.lineTo(4, -51); g.closePath(); g.fill();
        g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -46); g.quadraticCurveTo(0, -43, 6, -46); g.stroke();
        break;
      }
    }
    if (o.boss) { // crown
      const top = -enemyHeight(kind, false) - 6;
      g.save(); g.translate(0, top + (kind === "slime" ? 4 : 0) + bob * 0.5); g.rotate(-0.15);
      g.beginPath(); g.moveTo(-10, 0); g.lineTo(-11, -11); g.lineTo(-5, -5); g.lineTo(0, -13); g.lineTo(5, -5); g.lineTo(11, -11); g.lineTo(10, 0); g.closePath(); fs(g, "#ffd23a", 2);
      g.fillStyle = "#ff3b6b"; circle(g, 0, -4, 2); g.fill(); g.restore();
    }
    if (o.flash) { g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(255,255,255,${o.flash})`; g.fillRect(-50, -100, 100, 102); g.globalCompositeOperation = "source-over"; }
    g.restore();
  }

  // ------------------------------------------------------------------ princess, treasure, items
  function princess(g, x, y, s, t, happy) {
    g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 16);
    const bob = happy ? -Math.abs(Math.sin(t * 8)) * 5 : Math.sin(t * 2.5) * 1;
    g.translate(0, bob);
    g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(-12, -22, -7, -30); g.lineTo(7, -30); g.quadraticCurveTo(12, -22, 15, 0); g.closePath(); fs(g, "#ff7ab8", 2.4);
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-10, -8, 20, 3);
    circle(g, 0, -41, 11); fs(g, "#ffd9b8", 2.2);
    g.beginPath(); g.arc(0, -43, 12, Math.PI, 0); g.lineTo(13, -30); g.lineTo(8, -32); g.lineTo(9, -42); g.lineTo(-9, -42); g.lineTo(-8, -32); g.lineTo(-13, -30); g.closePath(); fs(g, "#ffcf3a", 2);
    g.beginPath(); g.moveTo(-7, -52); g.lineTo(-8, -60); g.lineTo(-3, -55); g.lineTo(0, -62); g.lineTo(3, -55); g.lineTo(8, -60); g.lineTo(7, -52); g.closePath(); fs(g, "#ffe14a", 1.6);
    eyes(g, -4, 4, -40, 1.8, INK, !happy && blinkAt(t, 3));
    g.fillStyle = "#ff8aa0"; circle(g, -7, -36, 2); g.fill(); circle(g, 7, -36, 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.arc(0, -36, 2.5, 0.2, Math.PI - 0.2); g.stroke();
    g.restore();
  }
  function chest(g, x, y, s, t, open, cursed) {
    g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 20);
    rr(g, -18, -22, 36, 22, 3); fs(g, cursed ? "#5a3a7a" : "#9a5a24", 2.4);
    g.fillStyle = cursed ? "#8a6aaa" : "#ffcf3a"; g.fillRect(-18, -14, 36, 3); g.fillRect(-3, -22, 6, 22);
    g.save(); g.translate(0, -22); if (open) g.rotate(-0.6);
    g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(-18, -14, 0, -14); g.quadraticCurveTo(18, -14, 18, 0); g.closePath(); fs(g, cursed ? "#6a4a8a" : "#b06a2a", 2.4);
    g.fillStyle = cursed ? "#8a6aaa" : "#ffcf3a"; g.fillRect(-3, -13, 6, 13); g.restore();
    if (cursed) { g.fillStyle = "#e8dcff"; circle(g, 0, -10, 4); g.fill(); g.fillStyle = INK; g.fillRect(-2.2, -11, 1.6, 1.6); g.fillRect(0.8, -11, 1.6, 1.6);
      for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; g.fillStyle = `rgba(190,120,255,${0.4 + 0.3 * Math.sin(a)})`; circle(g, Math.sin(a) * 12, -30 - ((t * 10 + i * 8) % 20), 2.5); g.fill(); } }
    else if (!open) { g.fillStyle = "#3a2a1a"; g.fillRect(-1.5, -18, 3, 4); }
    if (open && !cursed) { const gl = g.createRadialGradient(0, -24, 1, 0, -24, 22); gl.addColorStop(0, "rgba(255,240,120,.9)"); gl.addColorStop(1, "rgba(255,220,80,0)"); g.fillStyle = gl; g.fillRect(-24, -48, 48, 30); }
    g.restore();
  }
  function potion(g, x, y, s, t) {
    g.save(); g.translate(x, y + Math.sin(t * 3) * 1.5); g.scale(s, s); shadow(g, 12);
    g.beginPath(); g.moveTo(-4, -30); g.lineTo(4, -30); g.lineTo(4, -22); g.quadraticCurveTo(14, -18, 13, -8); g.quadraticCurveTo(12, 0, 0, 0); g.quadraticCurveTo(-12, 0, -13, -8); g.quadraticCurveTo(-14, -18, -4, -22); g.closePath(); fs(g, "rgba(230,245,255,.85)", 2.2);
    g.beginPath(); g.moveTo(-11.5, -11); g.quadraticCurveTo(0, -14 + Math.sin(t * 4), 11.5, -11); g.quadraticCurveTo(11, -1.5, 0, -1.5); g.quadraticCurveTo(-11, -1.5, -11.5, -11); g.fillStyle = "#3ad65a"; g.fill();
    rr(g, -5, -35, 10, 6, 2); fs(g, "#a8703c", 1.8);
    g.fillStyle = "rgba(255,255,255,.7)"; ell(g, -6, -14, 2, 4); g.fill();
    g.restore();
  }
  function bigSword(g, x, y, s, t) {
    g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 12);
    const gl = g.createRadialGradient(0, -24, 1, 0, -24, 26); gl.addColorStop(0, `rgba(255,220,80,${0.45 + 0.2 * Math.sin(t * 4)})`); gl.addColorStop(1, "rgba(255,220,80,0)");
    g.fillStyle = gl; g.fillRect(-26, -50, 52, 52);
    g.translate(0, Math.sin(t * 3) * 2); g.rotate(0.12);
    g.beginPath(); g.moveTo(-3.5, -12); g.lineTo(3.5, -12); g.lineTo(3.5, -44); g.lineTo(0, -50); g.lineTo(-3.5, -44); g.closePath(); fs(g, "#f4f7fb", 2.2);
    g.fillStyle = "#9fe6ff"; g.fillRect(-0.8, -44, 1.6, 30);
    rr(g, -11, -13, 22, 5, 2.5); fs(g, "#ffd23a", 2); rr(g, -2.5, -8, 5, 9, 2); fs(g, "#6b4426", 1.8);
    circle(g, 0, 2.5, 3); fs(g, "#ffd23a", 1.6);
    g.restore();
  }
  function spikes(g, x, y, s, t, up = 0.35) {
    g.save(); g.translate(x, y); g.scale(s, s);
    rr(g, -26, -4, 52, 6, 2); fs(g, "#4a4458", 2);
    for (let i = 0; i < 5; i++) { const sx = -20 + i * 10; g.beginPath(); g.moveTo(sx - 4.5, -3); g.lineTo(sx, -3 - 18 * up - 4); g.lineTo(sx + 4.5, -3); g.closePath(); fs(g, "#cfd8e6", 1.8); }
    g.restore();
  }
  function key(g, x, y, s, t, spin = true) {
    g.save(); g.translate(x, y + (spin ? Math.sin(t * 3) * 2 - 18 : 0)); g.scale(s * (spin ? Math.cos(t * 2) * 0.25 + 0.75 : 1), s);
    if (spin) { const gl = g.createRadialGradient(0, 0, 1, 0, 0, 20); gl.addColorStop(0, "rgba(255,230,90,.5)"); gl.addColorStop(1, "rgba(255,230,90,0)"); g.fillStyle = gl; g.fillRect(-20, -20, 40, 40); }
    g.beginPath(); g.arc(0, -8, 7, 0, Math.PI * 2); g.moveTo(3, -8); g.arc(0, -8, 3, 0, Math.PI * 2, true); fs(g, "#ffd23a", 2);
    g.beginPath(); g.moveTo(-2.2, -1.5); g.lineTo(2.2, -1.5); g.lineTo(2.2, 14); g.lineTo(-2.2, 14); g.closePath(); fs(g, "#ffd23a", 2);
    g.fillStyle = "#ffd23a"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.rect(2, 6, 5, 3); g.rect(2, 10.5, 4, 3); g.fill(); g.stroke();
    g.restore();
  }
  function shieldItem(g, x, y, s, t, float = true) {
    g.save(); g.translate(x, y + (float ? Math.sin(t * 3) * 2 - 6 : 0)); g.scale(s, s);
    if (float) { ell(g, 0, 6, 10, 2.2); g.fillStyle = "rgba(0,0,0,.25)"; g.fill(); }
    g.beginPath(); g.moveTo(-12, -24); g.lineTo(12, -24); g.lineTo(12, -10); g.quadraticCurveTo(12, 0, 0, 4); g.quadraticCurveTo(-12, 0, -12, -10); g.closePath(); fs(g, "#3a8dff", 2.4);
    g.beginPath(); g.moveTo(0, -24); g.lineTo(12, -24); g.lineTo(12, -10); g.quadraticCurveTo(12, 0, 0, 4); g.closePath(); g.fillStyle = "rgba(255,255,255,.2)"; g.fill();
    g.fillStyle = "#ffd23a"; g.fillRect(-1.5, -21, 3, 21); g.fillRect(-9, -15, 18, 3);
    g.restore();
  }
  function cage(g, x, y, w, h, lift) {
    g.save(); g.translate(0, -lift);
    g.strokeStyle = INK; g.lineWidth = 4.5; for (let i = 0; i <= 6; i++) { const bx = x + i * w / 6; g.beginPath(); g.moveTo(bx, y); g.lineTo(bx, y + h); g.stroke(); }
    g.strokeStyle = "#8a8fa6"; g.lineWidth = 2.6; for (let i = 0; i <= 6; i++) { const bx = x + i * w / 6; g.beginPath(); g.moveTo(bx, y); g.lineTo(bx, y + h); g.stroke(); }
    rr(g, x - 2, y + h * 0.45, w + 4, 5, 2); fs(g, "#8a8fa6", 2);
    g.restore();
  }
  function door(g, x, y, w, h, open) { // wooden locked door covering a room
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.translate(x, y); g.scale(1 - open, 1);
    rr(g, 0, 0, w, h + 6, 6); fs(g, "#8a5a2a", 3);
    g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(i * w / 5, 2); g.lineTo(i * w / 5, h); g.stroke(); }
    g.fillStyle = "#4a4458"; g.fillRect(0, h * 0.22, w, 6); g.fillRect(0, h * 0.74, w, 6);
    g.restore();
    if (open < 0.5) { // padlock
      g.save(); g.translate(x + w / 2, y + h * 0.52); g.globalAlpha = 1 - open * 2;
      g.beginPath(); g.arc(0, -9, 7, Math.PI, 0); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.strokeStyle = "#cfd8e6"; g.lineWidth = 3; g.stroke();
      rr(g, -11, -9, 22, 18, 4); fs(g, "#ffd23a", 2.6); g.fillStyle = INK; circle(g, 0, -2, 2.6); g.fill(); g.fillRect(-1.2, -1, 2.4, 6);
      g.restore();
    }
  }

  // ------------------------------------------------------------------ dungeon tiles
  function tile(g, x, y, sz, pal, kind, glow, t) {
    const d = sz * 0.12;
    rr(g, x + 2, y + 2 + d, sz - 4, sz - 4, sz * 0.14); g.fillStyle = "rgba(0,0,0,.45)"; g.fill();
    rr(g, x + 2, y + 2, sz - 4, sz - 4, sz * 0.14);
    const top = kind === "boss" ? "#a8323a" : kind === "start" ? "#3a6ad0" : pal.stone;
    const gr = g.createLinearGradient(x, y, x, y + sz); gr.addColorStop(0, top); gr.addColorStop(1, kind === "boss" ? "#6a1a22" : kind === "start" ? "#24449a" : pal.stone2);
    g.fillStyle = gr; g.fill(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke();
    g.fillStyle = "rgba(255,255,255,.18)"; rr(g, x + 6, y + 5, sz - 12, sz * 0.12, 4); g.fill();
    if (glow) { rr(g, x + 3, y + 3, sz - 6, sz - 6, sz * 0.13); g.lineWidth = 3.5 + Math.sin(t * 6) * 1.2; g.strokeStyle = `rgba(255,236,120,${0.75 + 0.25 * Math.sin(t * 6)})`; g.stroke(); }
  }

  window.TowerArt = { INK, FONT, PALETTES, rr, fs, circle, ell, bricks, drawSky, drawHills, drawGround, snowfall, torch, banner, flag, badge,
    hero, enemy, enemyKind, enemyHeight, princess, chest, potion, bigSword, spikes, key, shieldItem, cage, door, tile };
})();
