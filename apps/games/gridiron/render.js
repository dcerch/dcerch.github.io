// 16-Bit Gridiron: low-res canvas, field painter, pixel sprites and effects.
// The world is in yards: x across the field (0..53.3), y down it (0 = own end line, 10 = own goal, 110 = their goal).
// Portrait screens run the field up the screen; landscape screens run it left to right.
"use strict";
const R = (() => {
  const FW = 53.3, CX = FW / 2, MX = 9, MY = 9;
  const cv = document.getElementById("field"), g = cv.getContext("2d");
  const V = { W: 320, H: 480, S: 2, dpr: 1, portrait: true, ppy: 6, cssW: 320, cssH: 480 };
  const cam = { x: CX, y: 40, shx: 0, shy: 0 };
  let field = null, fieldKey = "";

  function resize() {
    const r = cv.parentElement.getBoundingClientRect();
    V.dpr = Math.min(window.devicePixelRatio || 1, 3); V.cssW = r.width; V.cssH = r.height;
    const dw = r.width * V.dpr, dh = r.height * V.dpr;
    V.S = Math.max(1, Math.round(Math.min(dw, dh) / 225));
    V.W = Math.ceil(dw / V.S); V.H = Math.ceil(dh / V.S);
    cv.width = V.W; cv.height = V.H;
    cv.style.width = (V.W * V.S / V.dpr) + "px"; cv.style.height = (V.H * V.S / V.dpr) + "px";
    V.portrait = V.H >= V.W;
    V.ppy = Math.min(V.W, V.H) / 42;
    g.imageSmoothingEnabled = false;
    field = null;
  }

  // world -> screen (virtual pixels)
  function toS(x, y, z = 0) {
    const zp = z * V.ppy * 0.85;
    if (V.portrait) return [V.W / 2 + (x - cam.x) * V.ppy + cam.shx, V.H * 0.62 - (y - cam.y) * V.ppy - zp + cam.shy];
    return [V.W * 0.36 + (y - cam.y) * V.ppy + cam.shx, (V.H + 22) / 2 + (x - cam.x) * V.ppy - zp + cam.shy];
  }
  // screen (virtual px) -> world
  function toW(sx, sy) {
    if (V.portrait) return [(sx - V.W / 2) / V.ppy + cam.x, (V.H * 0.62 - sy) / V.ppy + cam.y];
    return [(sy - (V.H + 22) / 2) / V.ppy + cam.x, (sx - V.W * 0.36) / V.ppy + cam.y];
  }
  // a drag in CSS pixels -> a world-space vector in yards
  function dragW(dx, dy) { const k = V.dpr / V.S / V.ppy; return V.portrait ? [dx * k, -dy * k] : [dy * k, dx * k]; }
  const cssToV = (cx, cy) => { const r = cv.getBoundingClientRect(); return [(cx - r.left) * V.W / r.width, (cy - r.top) * V.H / r.height]; };

  // ---------------------------------------------------------------- field
  function buildField(home, away) {
    const key = [V.W, V.H, V.ppy, home.c1, away.c1, home.name, away.name].join("|");
    if (field && fieldKey === key) return;
    fieldKey = key;
    const p = V.ppy, c = document.createElement("canvas");
    if (V.portrait) { c.width = Math.ceil((FW + 2 * MX) * p); c.height = Math.ceil((120 + 2 * MY) * p); }
    else { c.width = Math.ceil((120 + 2 * MY) * p); c.height = Math.ceil((FW + 2 * MX) * p); }
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false;
    const fp = (wx, wy) => V.portrait ? [(wx + MX) * p, (120 + MY - wy) * p] : [(wy + MY) * p, (wx + MX) * p];
    const rect = (x1, y1, x2, y2, col) => {
      const a = fp(x1, y1), b = fp(x2, y2);
      x.fillStyle = col; x.fillRect(Math.round(Math.min(a[0], b[0])), Math.round(Math.min(a[1], b[1])), Math.max(1, Math.round(Math.abs(b[0] - a[0]))), Math.max(1, Math.round(Math.abs(b[1] - a[1]))));
    };
    // stands with a pixel crowd
    x.fillStyle = "#2a2a3a"; x.fillRect(0, 0, c.width, c.height);
    const crowd = ["#e8c8a0", "#c08050", "#704020", "#f0d8b8", "#d84040", "#4060d8", "#f0f0f0", "#f0c020", home.c1, away.c1];
    for (let py = 0; py < c.height; py += 2) for (let px = 0; px < c.width; px += 2) if (Math.random() < 0.55) {
      x.fillStyle = crowd[Math.floor(Math.random() * crowd.length)]; x.fillRect(px, py, 1, 1);
    }
    rect(-4, -4, FW + 4, 124, "#1d5a26");
    rect(-4, -4, -3.4, 124, "#d8d8d8"); rect(FW + 3.4, -4, FW + 4, 124, "#d8d8d8");
    // grass
    for (let yy = 10; yy < 110; yy += 5) rect(0, yy, FW, yy + 5, (yy / 5) % 2 ? "#2f8f3a" : "#2a8434");
    rect(0, 0, FW, 10, shade(home.c1, -0.25)); rect(0, 110, FW, 120, shade(away.c1, -0.25));
    // lines
    for (let yy = 10; yy <= 110; yy += 5) rect(0, yy - 0.12, FW, yy + 0.12, "#f4f4f4");
    rect(0, 9.8, FW, 10.2, "#ffffff"); rect(0, 109.8, FW, 110.2, "#ffffff");
    for (let yy = 11; yy < 110; yy++) if (yy % 5) {
      rect(0.4, yy - 0.08, 1.2, yy + 0.08, "#e8e8e8"); rect(FW - 1.2, yy - 0.08, FW - 0.4, yy + 0.08, "#e8e8e8");
      rect(CX - 3.4, yy - 0.08, CX - 2.6, yy + 0.08, "#e8e8e8"); rect(CX + 2.6, yy - 0.08, CX + 3.4, yy + 0.08, "#e8e8e8");
    }
    rect(-0.25, 0, 0, 120, "#fff"); rect(FW, 0, FW + 0.25, 120, "#fff"); rect(0, -0.25, FW, 0, "#fff"); rect(0, 120, FW, 120.25, "#fff");
    // yard numbers
    for (let yy = 20; yy <= 100; yy += 10) {
      const n = String(yy <= 60 ? yy - 10 : 110 - yy);
      [7, FW - 7].forEach(xx => { const q = fp(xx, yy); FONT.text(x, n, q[0], q[1] - 3, { al: "c", c: "#f0f0f0" }); });
    }
    const mid = fp(CX, 60); FONT.text(x, "16-BIT", mid[0], mid[1] - 9, { al: "c", c: "rgba(255,255,255,.35)", s: 2 });
    // end zone names
    const ez = (wy, t, col) => {
      const q = fp(CX, wy); x.save(); x.translate(q[0], q[1]); if (!V.portrait) x.rotate(V.portrait ? 0 : (wy < 60 ? -Math.PI / 2 : Math.PI / 2));
      const s = Math.max(1, Math.floor(Math.min(3, (FW * p * 0.85) / Math.max(1, FONT.width(t))))); FONT.text(x, t, 0, -3.5 * s, { al: "c", s, c: col, sh: "rgba(0,0,0,.35)" }); x.restore();
    };
    ez(5, home.name, "#ffffffcc"); ez(115, away.name, "#ffffffcc");
    field = { c, o: fp(0, 0) };
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
    return "#" + ((1 << 24) + (f(r) << 16) + (f(gg) << 8) + f(b)).toString(16).slice(1);
  }
  const cdist = (a, b) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); return Math.abs((p >> 16) - (q >> 16)) + Math.abs(((p >> 8) & 255) - ((q >> 8) & 255)) + Math.abs((p & 255) - (q & 255)); };

  // ---------------------------------------------------------------- sprites
  // 7x12 templates. H helmet, C stripe, K skin, M mask, T trim, J jersey, P pants, L leg, B boot
  const TOP = {
    front: ["..HHH..", ".HHHHH.", ".HKKKH.", ".HMMMH.", "TJJJJJT", "KJJJJJK", ".JJJJJ.", ".PPPPP.", ".PP.PP."],
    back: ["..HCH..", ".HHCHH.", ".HHCHH.", ".HHHHH.", "TJJJJJT", "KJTTTJK", ".JJJJJ.", ".PPPPP.", ".PP.PP."],
    side: ["..HHH..", ".HHHHH.", ".HHHKK.", ".HHHMMM", "..TJJT.", "..JJJK.", "..JJJ..", "..PPP..", "..PPP.."]
  };
  const LEGS = {
    front: [[".LL.LL.", ".LL.LL.", ".BB.BB."], [".LL.LL.", "LL...L.", "B....B."], [".LL.LL.", ".L...LL", ".B....B"]],
    side: [["..L.L..", "..L.L..", "..B.B.."], ["..LL...", ".L..L..", "B....B."], ["...LL..", "..LL...", "..BB..."]]
  };
  const sprCache = {};
  function sprite(view, frame, pal) {
    const key = view + frame + pal.J + pal.T + pal.H + pal.K;
    if (sprCache[key]) return sprCache[key];
    const c = document.createElement("canvas"); c.width = 7; c.height = 12; const x = c.getContext("2d");
    const base = view === "left" || view === "right" ? "side" : view;
    const rows = [...TOP[base], ...LEGS[base === "side" ? "side" : "front"][frame]];
    const col = { H: pal.H, C: pal.T, K: pal.K, M: "#a8a8a8", T: pal.T, J: pal.J, P: pal.P, L: pal.K, B: "#111" };
    rows.forEach((r, yy) => [...r].forEach((ch, xx) => {
      if (ch === ".") return; x.fillStyle = col[ch];
      x.fillRect(view === "left" ? 6 - xx : xx, yy, 1, 1);
    }));
    return (sprCache[key] = c);
  }
  // which way a player appears to face on screen
  function view(e) {
    let dx = e.vx, dy = e.vy;
    if (Math.hypot(dx, dy) < 0.6) { dx = 0; dy = e.side === "O" ? 1 : -1; }
    if (V.portrait) return Math.abs(dx) > Math.abs(dy) * 1.3 ? (dx > 0 ? "right" : "left") : (dy > 0 ? "back" : "front");
    return Math.abs(dy) > Math.abs(dx) * 0.8 ? (dy > 0 ? "right" : "left") : (dx > 0 ? "front" : "back");
  }
  function drawPlayer(e) {
    const [sx, sy] = toS(e.x, e.y, 0);
    // shadow
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(Math.round(sx - 3), Math.round(sy - 1), 7, 2);
    const [px, py] = toS(e.x, e.y, e.z || 0);
    const moving = Math.hypot(e.vx, e.vy) > 0.8, frame = e.state === "ok" && moving ? 1 + (Math.floor(e.anim * 2.2) % 2) : 0;
    const sp = sprite(e.state === "ok" ? view(e) : "front", frame, e.pal);
    if (e.state === "ok") {
      g.drawImage(sp, Math.round(px - 3), Math.round(py - 12));
      if (e.stiff > 0) { g.fillStyle = e.pal.K; const d = view(e); g.fillRect(Math.round(px + (d === "left" ? -6 : 3)), Math.round(py - 8), 3, 1); }
    } else {
      g.save(); g.translate(Math.round(px), Math.round(py - 3)); g.rotate(e.state === "air" ? e.ang : (e.lie || 1.5708)); g.drawImage(sp, -3, -6); g.restore();
    }
  }
  function drawBall(b) {
    const [sx, sy] = toS(b.x, b.y, 0), [bx, by] = toS(b.x, b.y, b.z);
    g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(Math.round(sx - 1), Math.round(sy), 3, 1);
    const big = b.z > 3 ? 1 : 0;
    g.fillStyle = "#7a3a12"; g.fillRect(Math.round(bx - 1 - big), Math.round(by - 1 - big), 3 + 2 * big, 2 + big);
    g.fillStyle = "#fff"; g.fillRect(Math.round(bx), Math.round(by - 1), 1, 1);
  }

  // ---------------------------------------------------------------- effects
  const FX = { parts: [], rings: [], cracks: [], pops: [], ghosts: [], bolts: [], shake: 0, flash: 0, snow: [] };
  function resetFX(keepCracks) { FX.parts.length = 0; FX.rings.length = 0; FX.pops.length = 0; FX.ghosts.length = 0; FX.bolts.length = 0; if (!keepCracks) FX.cracks.length = 0; FX.shake = 0; FX.flash = 0; }
  function burst(x, y, n, cols, sp = 6, up = 6, life = 0.8, size = 1, z = 0.3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = sp * (0.3 + Math.random());
      FX.parts.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * (0.4 + Math.random()), life: life * (0.6 + Math.random() * 0.6), col: cols[i % cols.length], size });
    }
  }
  function ring(x, y, max, col = "#fff", life = 0.45) { FX.rings.push({ x, y, max, col, life, t: 0 }); }
  function crack(x, y, power) {
    const segs = [], arms = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < arms; i++) {
      let a = Math.random() * 6.283, px = x, py = y; const len = 1.5 + power * 0.25 + Math.random() * 2;
      for (let k = 0; k < 4; k++) { a += (Math.random() - 0.5) * 1.1; const nx = px + Math.cos(a) * len / 4, ny = py + Math.sin(a) * len / 4; segs.push([px, py, nx, ny]); px = nx; py = ny; }
    }
    FX.cracks.push({ segs }); if (FX.cracks.length > 40) FX.cracks.shift();
  }
  function pop(x, y, text, col = "#ffd800", s = 1, life = 1.3) { FX.pops.push({ x, y, z: 2.5, text, col, s, life, t: 0 }); }
  function bolt(x, y) {
    const [sx, sy] = toS(x, y, 0), pts = [[sx + (Math.random() - 0.5) * 40, -10]];
    for (let k = 1; k <= 7; k++) pts.push([sx + (Math.random() - 0.5) * 18 * (1 - k / 8), -10 + (sy + 10) * k / 7]);
    FX.bolts.push({ pts, life: 0.35, wx: x, wy: y });
  }
  function stepFX(dt, grav) {
    FX.parts = FX.parts.filter(p => {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= grav * dt; p.z += p.vz * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.7; p.vy *= 0.7; }
      return p.life > 0;
    });
    FX.rings = FX.rings.filter(r => (r.t += dt) < r.life);
    FX.pops = FX.pops.filter(p => { p.t += dt; p.z += dt * 2.5; return p.t < p.life; });
    FX.ghosts = FX.ghosts.filter(gh => (gh.a -= dt * 2.5) > 0);
    FX.bolts = FX.bolts.filter(b => (b.life -= dt) > 0);
    FX.shake *= Math.pow(0.0008, dt); if (FX.shake < 0.3) FX.shake = 0;
    FX.flash = Math.max(0, FX.flash - dt * 2.5);
  }

  // ---------------------------------------------------------------- frame
  function beginFrame(home, away) {
    buildField(home, away);
    cam.shx = FX.shake ? Math.round((Math.random() - 0.5) * 2 * FX.shake) : 0;
    cam.shy = FX.shake ? Math.round((Math.random() - 0.5) * 2 * FX.shake) : 0;
    g.fillStyle = "#1d5a26"; g.fillRect(0, 0, V.W, V.H);
    const o = toS(0, 0);
    g.drawImage(field.c, Math.round(o[0] - field.o[0]), Math.round(o[1] - field.o[1]));
  }
  function line(x1, y1, x2, y2, col, w = 1) {
    const a = toS(x1, y1), b = toS(x2, y2); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  }
  function wline(y, col) { // a line across the field at yard y
    const a = toS(0, y), b = toS(FW, y); g.fillStyle = col;
    if (V.portrait) g.fillRect(Math.round(a[0]), Math.round(a[1]) - 1, Math.round(b[0] - a[0]), 2); else g.fillRect(Math.round(a[0]) - 1, Math.round(a[1]), 2, Math.round(b[1] - a[1]));
  }
  function drawCracks() {
    g.lineWidth = 1;
    FX.cracks.forEach(c => { g.strokeStyle = "#1a1208"; g.beginPath(); c.segs.forEach(s => { const a = toS(s[0], s[1]), b = toS(s[2], s[3]); g.moveTo(Math.round(a[0]) + .5, Math.round(a[1]) + .5); g.lineTo(Math.round(b[0]) + .5, Math.round(b[1]) + .5); }); g.stroke(); });
  }
  function drawFXWorld() {
    FX.ghosts.forEach(gh => { g.globalAlpha = Math.max(0, gh.a) * 0.5; const [sx, sy] = toS(gh.x, gh.y, 0); g.drawImage(gh.spr, Math.round(sx - 3), Math.round(sy - 12)); });
    g.globalAlpha = 1;
    FX.parts.forEach(p => { const [sx, sy] = toS(p.x, p.y, p.z); g.fillStyle = p.col; g.fillRect(Math.round(sx), Math.round(sy), p.size, p.size); });
    FX.rings.forEach(r => {
      const [sx, sy] = toS(r.x, r.y), k = r.t / r.life, rad = Math.max(1, r.max * V.ppy * k);
      g.globalAlpha = 1 - k; g.strokeStyle = r.col; g.lineWidth = 2; g.beginPath(); g.ellipse(sx, sy, rad, rad * 0.6, 0, 0, 6.283); g.stroke(); g.globalAlpha = 1;
    });
    FX.bolts.forEach(b => {
      g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); b.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
      g.strokeStyle = "#8af"; g.lineWidth = 1; g.stroke();
    });
    FX.pops.forEach(p => {
      const [sx, sy] = toS(p.x, p.y, p.z), a = p.t / p.life; if (a > 0.75 && Math.floor(p.t * 20) % 2) return;
      FONT.text(g, p.text, sx, sy - 20, { al: "c", c: p.col, ol: "#000", s: p.s });
    });
  }
  function drawSnow(dt) {
    if (FX.snow.length < 90) for (let i = 0; i < 90; i++) FX.snow.push([Math.random() * V.W, Math.random() * V.H, 0.5 + Math.random()]);
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(0, 0, V.W, V.H); g.fillStyle = "#fff";
    FX.snow.forEach(s => { s[1] += s[2] * 40 * dt; s[0] += Math.sin(s[1] / 20) * 0.4 + 8 * dt; if (s[1] > V.H) { s[1] = -2; s[0] = Math.random() * V.W; } if (s[0] > V.W) s[0] = 0; g.fillRect(Math.round(s[0]), Math.round(s[1]), s[2] > 1 ? 2 : 1, s[2] > 1 ? 2 : 1); });
  }
  function endFrame() { if (FX.flash > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(0.85, FX.flash)})`; g.fillRect(0, 0, V.W, V.H); } }

  return { FW, CX, V, cam, g, cv, resize, toS, toW, dragW, cssToV, beginFrame, endFrame, drawPlayer, drawBall, sprite, view, line, wline,
    FX, resetFX, burst, ring, crack, pop, bolt, stepFX, drawCracks, drawFXWorld, drawSnow, shade, cdist, text: (s, x, y, o) => FONT.text(g, s, x, y, o) };
})();
