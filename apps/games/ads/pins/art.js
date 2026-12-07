/* Pull the Pin! — all art drawn in code. Characters are drawn with their feet at (0,0), facing right. */
"use strict";
window.PinsArt = (() => {
  const OL = "#1b1c26", TAU = Math.PI * 2;
  const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r > 0 ? r : 0, 0, TAU); };
  const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx > 0 ? rx : 0, ry > 0 ? ry : 0, rot, 0, TAU); };
  function fs(g, fill, lw = 1.3) { g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = OL; g.stroke(); }
  function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function limb(g, x1, y1, x2, y2, w, col) {
    g.lineCap = "round"; g.strokeStyle = OL; g.lineWidth = w + 2.4; line(g, x1, y1, x2, y2);
    g.strokeStyle = col; g.lineWidth = w; line(g, x1, y1, x2, y2);
  }
  const charred = e => e.dead === "burn" || e.dead === "boom";
  const pal = e => c => charred(e) ? "#2e2724" : e.dead === "soak" ? mix(c, "#5d8fd6", 0.35) : c;
  function mix(a, b, t) {
    const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a.length === 4 ? "#" + [...a.slice(1)].map(c => c + c).join("") : a), B = p(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  }

  // ---------------------------------------------------------------- faces
  function eyes(g, e, x, y, T, gap = 4.2, big = 1) {
    const d = e.dead;
    if (d === "ko" || d === "spike" || d === "squash") {
      g.strokeStyle = OL; g.lineWidth = 1.3;
      for (const ex of [x - gap / 2, x + gap / 2]) { line(g, ex - 1.6, y - 1.6, ex + 1.6, y + 1.6); line(g, ex + 1.6, y - 1.6, ex - 1.6, y + 1.6); }
      return;
    }
    if (e.mood === "happy" && !d) {
      g.strokeStyle = OL; g.lineWidth = 1.4; g.lineCap = "round";
      for (const ex of [x - gap / 2, x + gap / 2]) { g.beginPath(); g.arc(ex, y + 1, 1.9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      return;
    }
    const blink = !d && (T * 0.6 + (e.seed || 0)) % 3.2 < 0.12;
    for (const ex of [x - gap / 2, x + gap / 2]) {
      if (blink) { g.strokeStyle = OL; g.lineWidth = 1.3; line(g, ex - 1.8, y, ex + 1.8, y); continue; }
      ell(g, ex, y, 2.2 * big, 2.8 * big); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 0.9; g.strokeStyle = OL; g.stroke();
      const pr = e.mood === "worry" ? 0.9 : 1.25, look = d ? 0 : (e.mood === "worry" ? Math.sin(T * 9) * 0.7 : 0.7);
      circ(g, ex + look, y + 0.3, pr * big); g.fillStyle = "#111"; g.fill();
    }
    if (e.mood === "worry" && !d) {
      g.strokeStyle = OL; g.lineWidth = 1.2;
      line(g, x - gap / 2 - 2, y - 3.4, x - gap / 2 + 1.6, y - 4.6); line(g, x + gap / 2 - 1.6, y - 4.6, x + gap / 2 + 2, y - 3.4);
    }
  }
  function mouth(g, e, x, y, T) {
    g.lineCap = "round";
    if (e.dead) { g.strokeStyle = charred(e) ? "#ddd" : OL; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 2, y + 0.5); for (let i = 1; i <= 4; i++) g.lineTo(x - 2 + i, y + (i % 2 ? -0.6 : 0.6)); g.stroke(); return; }
    if (e.mood === "happy") { g.beginPath(); g.moveTo(x - 2.6, y - 0.8); g.quadraticCurveTo(x, y + 4, x + 2.6, y - 0.8); g.closePath(); fs(g, "#c2273a", 0.9); return; }
    if (e.mood === "worry") { ell(g, x, y + 0.6, 1.3, 1.6 + Math.sin(T * 12) * 0.3); fs(g, "#5a1520", 0.8); return; }
    g.strokeStyle = OL; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y - 1.2, 2, 0.35 * Math.PI, 0.75 * Math.PI); g.stroke();
  }
  function sweat(g, x, y, T) {
    const k = (T * 1.6) % 1; g.globalAlpha = 1 - k;
    g.beginPath(); g.moveTo(x, y + k * 6 - 3); g.quadraticCurveTo(x + 2.2, y + k * 6 + 1, x, y + k * 6 + 2); g.quadraticCurveTo(x - 2.2, y + k * 6 + 1, x, y + k * 6 - 3);
    g.fillStyle = "#8fd3ff"; g.fill(); g.globalAlpha = 1;
  }
  function koStars(g, x, y, T) {
    for (let i = 0; i < 3; i++) {
      const a = T * 4 + i * TAU / 3, sx = x + Math.cos(a) * 8, sy = y + Math.sin(a) * 2.6;
      star(g, sx, sy, 2.4, "#ffe14a");
    }
  }
  function star(g, x, y, r, c) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 0.7; g.strokeStyle = OL; g.stroke();
  }
  function heart(g, x, y, r, c = "#ff3b6b") {
    g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.4, x, y - r * 0.5);
    g.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); fs(g, c, 0.8);
  }

  // ---------------------------------------------------------------- arm poses (shoulder at sx,-25)
  function hands(e, T, side) {
    const sw = e.walking ? Math.sin(T * 16) : 0;
    if (e.dead) return [side * 9, -16];
    if (e.mood === "happy") return [side * 9 + 1, -45 + Math.sin(T * 12 + side) * 2];
    if (e.mood === "worry") return [side * 3.5 + 2.5, -33];
    if (e.walking) return [side * 4 + sw * side * 6, -14];
    return [side * 8.5, -14 + Math.sin(T * 2 + side) * 0.6];
  }
  function arm(g, e, T, side, sleeve, glove) {
    const [hx, hy] = hands(e, T, side), sx = side * 6.5, sy = -25.5;
    const mx = (sx + hx) / 2 + side * 2.5, my = (sy + hy) / 2;
    g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = OL; g.lineWidth = 6; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, hx, hy); g.stroke();
    g.strokeStyle = sleeve; g.lineWidth = 3.6; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, hx, hy); g.stroke();
    circ(g, hx, hy, 2.5); fs(g, glove, 1);
  }
  function legs(g, e, T, col, shoe, thin = 4.4) {
    const sw = e.walking && !e.dead ? Math.sin(T * 16) * 3 : 0, hop = e.mood === "happy" && !e.dead;
    limb(g, -3, -13, -3 - sw, -2.5, thin, col); limb(g, 3, -13, 3 + sw, -2.5, thin, col);
    ell(g, -2 - sw, -1.6, 3.8, 2); fs(g, shoe, 1); ell(g, 4 + sw, -1.6, 3.8, 2); fs(g, shoe, 1);
    return hop;
  }

  // ---------------------------------------------------------------- Barnaby the butler
  function butler(g, e, T) {
    const p = pal(e);
    legs(g, e, T, p("#2d3040"), p("#111"));
    g.beginPath(); g.moveTo(-5, -21); g.lineTo(-11 - (e.walking ? Math.sin(T * 16) : 0), -7); g.lineTo(-3, -13); g.closePath(); fs(g, p("#1d2030"));
    arm(g, e, T, -1, p("#22263a"), p("#f4f4f4"));
    g.beginPath(); g.moveTo(-7, -28.5); g.lineTo(7, -28.5); g.lineTo(8, -12); g.lineTo(-8, -12); g.closePath(); fs(g, p("#262b40"));
    g.beginPath(); g.moveTo(-3.6, -28.5); g.lineTo(3.6, -28.5); g.lineTo(0.6, -16); g.closePath(); g.fillStyle = p("#ffffff"); g.fill();
    circ(g, 1.6, -19, 0.8); g.fillStyle = p("#c9a227"); g.fill(); circ(g, 2.2, -15.5, 0.8); g.fill();
    g.beginPath(); g.moveTo(0, -27); g.lineTo(-3.6, -29.2); g.lineTo(-3.6, -24.8); g.closePath(); g.moveTo(0, -27); g.lineTo(3.6, -29.2); g.lineTo(3.6, -24.8); g.closePath(); fs(g, p("#e0412f"), 0.8);
    // head
    circ(g, 0.5, -36.5, 8.6); fs(g, p("#ffd2a6"));
    ell(g, -6.6, -35.5, 2, 2.6); fs(g, p("#f4b98a"), 0.9);
    ell(g, -6.4, -39.8, 3, 2.4); fs(g, p("#e3e6ee"), 0.9); ell(g, 6.8, -40.4, 1.6, 1.6); 
    if (!charred(e)) { g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.3; g.beginPath(); g.arc(0, -38, 6, -2.5, -1.7); g.stroke(); }
    if (e.dead === "boom") for (let i = -3; i <= 3; i++) { g.strokeStyle = "#222"; g.lineWidth = 1.2; line(g, i * 2, -44, i * 3, -49 - (i % 2) * 2); }
    eyes(g, e, 3.6, -37.6, T);
    ell(g, 4.2, -32.4, 4.4, 1.7); fs(g, p("#d8dbe3"), 0.9);
    mouth(g, e, 4.6, -29.6, T);
    arm(g, e, T, 1, p("#262b40"), p("#ffffff"));
    if (e.mood === "worry" && !e.dead) sweat(g, -5, -48, T);
  }

  // ---------------------------------------------------------------- the lady (Barnaby's sweetheart, Rosalind)
  function lady(g, e, T) {
    const p = pal(e);
    legs(g, e, T, p("#ffcfae"), p("#d8304a"), 3);
    ell(g, -6, -38, 5.5, 7.5); fs(g, p("#f2b632"));
    arm(g, e, T, -1, p("#ffcfae"), p("#ffcfae"));
    g.beginPath(); g.moveTo(-4.5, -28); g.lineTo(4.5, -28); g.lineTo(10, -9); g.quadraticCurveTo(0, -6, -10, -9); g.closePath(); fs(g, p("#ff6fa8"));
    g.strokeStyle = p("#ffd1e4"); g.lineWidth = 1.2; line(g, -8, -11, 8, -11);
    circ(g, 0.8, -36, 8); fs(g, p("#ffd9bd"));
    g.beginPath(); g.arc(0.8, -38, 8.4, Math.PI * 0.95, Math.PI * 2.05); g.lineTo(6, -37); g.quadraticCurveTo(0, -41, -6, -35); g.closePath(); fs(g, p("#f2b632"));
    circ(g, -2, -46, 3.4); fs(g, p("#f2b632"));
    eyes(g, e, 3.6, -36.2, T, 4.2);
    if (!e.dead && e.mood !== "happy") { g.strokeStyle = OL; g.lineWidth = 0.9; line(g, 5.8, -38.6, 7, -39.6); line(g, 1.6, -38.6, 0.8, -39.8); }
    circ(g, 1, -32.5, 1.4); g.fillStyle = "rgba(255,120,140,.5)"; g.fill(); circ(g, 7.2, -32.8, 1.2); g.fill();
    mouth(g, e, 4.6, -30.4, T);
    arm(g, e, T, 1, p("#ffcfae"), p("#ffcfae"));
    if (e.mood === "worry" && !e.dead) sweat(g, -6, -50, T);
  }

  // ---------------------------------------------------------------- the burglar / the pirate
  function crook(g, e, T, pirate) {
    const p = pal(e);
    legs(g, e, T, p(pirate ? "#3a3f5c" : "#30333f"), p("#1a1a1a"));
    if (!pirate) { ell(g, -10, -24, 6, 7); fs(g, p("#b08a5a")); g.strokeStyle = OL; g.lineWidth = 1; line(g, -12, -30, -8, -30); }
    arm(g, e, T, -1, p(pirate ? "#ffffff" : "#ffffff"), p("#f0c49a"));
    g.save(); g.beginPath(); g.moveTo(-7.5, -28.5); g.lineTo(7.5, -28.5); g.lineTo(8.5, -12); g.lineTo(-8.5, -12); g.closePath();
    g.fillStyle = p("#ffffff"); g.fill(); g.clip();
    g.fillStyle = p(pirate ? "#d6343a" : "#22242e"); for (let y = -27; y < -12; y += 4.4) g.fillRect(-10, y, 20, 2.2);
    g.restore(); g.lineWidth = 1.3; g.strokeStyle = OL; g.stroke();
    circ(g, 0.5, -36.5, 8.4); fs(g, p("#f0c49a"));
    if (!charred(e)) { g.fillStyle = "rgba(60,60,70,.25)"; g.beginPath(); g.arc(1.5, -33, 6.5, 0.1, Math.PI - 0.1); g.fill(); }
    if (pirate) {
      g.beginPath(); g.arc(0.5, -38.5, 8.6, Math.PI, TAU); g.closePath(); fs(g, p("#d6343a"));
      g.beginPath(); g.moveTo(-8, -40); g.lineTo(-13, -37 + Math.sin(T * 6)); g.lineTo(-12, -42); g.closePath(); fs(g, p("#d6343a"), 1);
      for (let i = -5; i <= 5; i += 3.5) { circ(g, i, -43, 0.9); g.fillStyle = "#fff"; g.fill(); }
      eyes(g, e, 3.6, -36.8, T);
      ell(g, 1.5, -36.8, 2.6, 2.8); fs(g, "#111", 0.8); g.strokeStyle = "#111"; g.lineWidth = 0.9; line(g, -6, -40, 7, -35);
    } else {
      g.beginPath(); g.arc(0.5, -38.5, 8.7, Math.PI * 0.98, TAU * 1.01); g.lineTo(9, -38); g.lineTo(-8, -38); g.closePath(); fs(g, p("#24262f"));
      circ(g, 0.5, -48, 2.4); fs(g, p("#d8343a"), 1);
      g.fillStyle = p("#111"); g.fillRect(-7.5, -39.6, 16.5, 4.6);
      eyes(g, e, 3.6, -37.4, T, 4.4, 0.85);
    }
    mouth(g, e, 4.6, -30.6, T);
    if (!e.dead && e.mood !== "happy") { g.strokeStyle = OL; g.lineWidth = 1.3; line(g, 0.4, -41.6, 3.8, -40.4); line(g, 5.6, -40.4, 8.4, -41.8); }
    arm(g, e, T, 1, p("#ffffff"), p("#f0c49a"));
  }

  // ---------------------------------------------------------------- the wolf
  function wolf(g, e, T) {
    const p = pal(e), walk = e.walking && !e.dead ? Math.sin(T * 18) * 3 : 0;
    const legC = p("#6b7183");
    limb(g, -9, -10, -9 - walk, -1.5, 3.6, legC); limb(g, 9, -10, 9 + walk, -1.5, 3.6, legC);
    g.beginPath(); g.moveTo(-15, -15); g.quadraticCurveTo(-24, -22 + Math.sin(T * 5) * 2, -22, -29); g.quadraticCurveTo(-19, -20, -13, -13); fs(g, p("#7d8598"));
    ell(g, -1, -14, 15, 7.5); fs(g, p("#8a92a6"));
    ell(g, 0, -11, 10, 3.4); g.fillStyle = p("#c6ccd8"); g.fill();
    limb(g, -5, -10, -5 + walk, -1.5, 3.6, p("#7d8598")); limb(g, 5, -10, 5 - walk, -1.5, 3.6, p("#7d8598"));
    // head
    g.beginPath(); g.moveTo(9, -27); g.lineTo(11, -35); g.lineTo(15, -28); fs(g, p("#7d8598"));
    g.beginPath(); g.moveTo(15, -27); g.lineTo(19, -34); g.lineTo(20, -25); fs(g, p("#7d8598"));
    circ(g, 15, -22, 7.6); fs(g, p("#8a92a6"));
    g.beginPath(); g.moveTo(17, -25); g.quadraticCurveTo(26, -24, 26.5, -20); g.quadraticCurveTo(24, -15, 17, -16.5); g.closePath(); fs(g, p("#c6ccd8"));
    circ(g, 26, -21.6, 1.6); g.fillStyle = "#111"; g.fill();
    if (!e.dead) { g.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(19 + i * 2.2, -16.8); g.lineTo(20.1 + i * 2.2, -14.5); g.lineTo(21.2 + i * 2.2, -16.8); g.fill(); } }
    const fake = Object.assign({}, e, { mood: e.mood === "happy" ? "idle" : e.mood });
    eyes(g, fake, 15.5, -24.5, T, 3.6, 0.8);
    if (!e.dead) { g.strokeStyle = OL; g.lineWidth = 1.4; line(g, 12.2, -28, 15.6, -26.6); line(g, 16.6, -26.6, 19.6, -28.2); }
  }

  // ---------------------------------------------------------------- the cat
  function cat(g, e, T) {
    const p = pal(e);
    g.beginPath(); g.moveTo(-6, -3); g.quadraticCurveTo(-15, -6, -12 + Math.sin(T * 3) * 2, -17); g.lineWidth = 3.6; g.strokeStyle = OL; g.stroke(); g.lineWidth = 2; g.strokeStyle = p("#f28b2c"); g.stroke();
    ell(g, -1, -7, 7, 6.5); fs(g, p("#f59a3a"));
    ell(g, 1, -3, 3, 2.6); g.fillStyle = p("#ffe0bd"); g.fill();
    g.beginPath(); g.moveTo(-2.5, -18); g.lineTo(-3, -24); g.lineTo(1, -20); g.moveTo(4, -20); g.lineTo(7.5, -24); g.lineTo(7.5, -18); fs(g, p("#f59a3a"), 1);
    circ(g, 2.5, -15, 6.4); fs(g, p("#f59a3a"));
    g.strokeStyle = p("#c45f12"); g.lineWidth = 1; line(g, 0, -20.6, 0.5, -18.6); line(g, 3, -21.2, 3, -19);
    eyes(g, e, 3.4, -15.6, T, 4, 0.78);
    circ(g, 4.2, -12.6, 0.9); g.fillStyle = "#e25a7a"; g.fill();
    g.strokeStyle = "rgba(30,30,30,.55)"; g.lineWidth = 0.6; line(g, 6, -12.4, 10, -13.4); line(g, 6, -11.8, 10, -11.4);
    if (e.mood === "worry" && !e.dead) sweat(g, -3, -26, T);
  }

  // ---------------------------------------------------------------- props
  function chest(g, e, T) {
    const open = e.open;
    if (open) { g.globalAlpha = 0.45 + Math.sin(T * 6) * 0.15; circ(g, 0, -18, 20); const rg = g.createRadialGradient(0, -18, 2, 0, -18, 20); rg.addColorStop(0, "#fff6b0"); rg.addColorStop(1, "rgba(255,210,40,0)"); g.fillStyle = rg; g.fill(); g.globalAlpha = 1; }
    g.beginPath(); g.rect(-14, -15, 28, 15); fs(g, "#9c5a26");
    g.fillStyle = "#7a4219"; g.fillRect(-13.4, -8, 26.8, 1.4);
    if (open) {
      for (let i = 0; i < 5; i++) { circ(g, -9 + i * 4.5, -16 - (i % 2) * 2, 3); fs(g, "#ffd21a", 0.8); }
      g.beginPath(); g.moveTo(-14, -15); g.lineTo(-14, -30); g.quadraticCurveTo(0, -34, 14, -30); g.lineTo(14, -15); fs(g, "#a8622b");
    } else {
      g.beginPath(); g.moveTo(-14, -15); g.lineTo(-14, -19); g.quadraticCurveTo(0, -27, 14, -19); g.lineTo(14, -15); g.closePath(); fs(g, "#a8622b");
    }
    g.fillStyle = "#ffc93a"; g.strokeStyle = OL; g.lineWidth = 1;
    for (const x of [-11, 8]) { g.beginPath(); g.rect(x, open ? -30 : -22, 3, open ? 30 : 22); g.fill(); g.stroke(); }
    g.beginPath(); g.rect(-2.6, -17, 5.2, 6); fs(g, "#ffc93a", 1);
    circ(g, 0, -14.6, 1); g.fillStyle = "#333"; g.fill();
  }
  function bomb(g, e, T) {
    const lit = e.fuse > 0, flash = lit && Math.sin(T * 40) > 0;
    circ(g, 0, -9, 9); fs(g, flash ? "#d33" : "#262833");
    g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -9, 6, -2.6, -1.8); g.stroke();
    g.beginPath(); g.rect(-3, -20, 6, 3.4); fs(g, "#7b7f8c", 1);
    g.strokeStyle = "#a8875a"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(3, -25, 6, -23); g.stroke();
    if (lit) { for (let i = 0; i < 5; i++) { const a = T * 30 + i * 1.3; g.strokeStyle = i % 2 ? "#ffd21a" : "#ff7a1a"; g.lineWidth = 1; line(g, 6, -23, 6 + Math.cos(a) * 4, -23 + Math.sin(a) * 4); } }
    g.fillStyle = "#fff"; g.font = "bold 7px sans-serif"; g.textAlign = "center"; g.fillText("☠", 0, -6.5);
  }
  function crate(g, e, T) {
    const burn = e.burn > 0;
    g.beginPath(); g.rect(-13, -26, 26, 26); fs(g, burn ? mix("#c98a45", "#2e2724", Math.min(1, 1 - e.burn / 1.4)) : "#c98a45");
    g.strokeStyle = "#7a4d1e"; g.lineWidth = 1.2; g.strokeRect(-10, -23, 20, 20); line(g, -10, -23, 10, -3); line(g, -10, -3, 10, -23);
    g.strokeStyle = OL; g.lineWidth = 1.3; g.strokeRect(-13, -26, 26, 26);
    if (burn) flames(g, 0, -24, 12, T, 0.9);
  }
  function flames(g, x, y, w, T, s = 1) {
    for (let i = 0; i < 5; i++) {
      const fx = x - w / 2 + (i + 0.5) * w / 5, fh = (7 + Math.sin(T * 13 + i * 2) * 3) * s;
      g.beginPath(); g.moveTo(fx - 3 * s, y); g.quadraticCurveTo(fx - 2 * s, y - fh * 0.6, fx, y - fh); g.quadraticCurveTo(fx + 2 * s, y - fh * 0.6, fx + 3 * s, y); g.closePath();
      g.fillStyle = i % 2 ? "#ffb21a" : "#ff6a1a"; g.fill();
      g.beginPath(); g.moveTo(fx - 1.4 * s, y); g.quadraticCurveTo(fx, y - fh * 0.5, fx + 1.4 * s, y); g.fillStyle = "#fff3a0"; g.fill();
    }
  }
  function fireplace(g, e, T) {
    g.beginPath(); g.rect(-22, -44, 44, 44); fs(g, "#9a4b33");
    g.strokeStyle = "#6e3020"; g.lineWidth = 0.8;
    for (let y = -38; y < 0; y += 6) line(g, -21.5, y, 21.5, y);
    g.beginPath(); g.rect(-25, -48, 50, 6); fs(g, "#6b4a2d");
    g.beginPath(); g.moveTo(-13, 0); g.lineTo(-13, -22); g.quadraticCurveTo(0, -36, 13, -22); g.lineTo(13, 0); g.closePath(); fs(g, "#1a1012");
    if (e.lit) {
      const rg = g.createRadialGradient(0, -8, 2, 0, -10, 40); rg.addColorStop(0, "rgba(255,190,60,.55)"); rg.addColorStop(1, "rgba(255,120,20,0)");
      g.fillStyle = rg; g.fillRect(-45, -55, 90, 60);
      flames(g, 0, -4, 20, T, 1.3);
    }
    g.beginPath(); g.rect(-11, -5, 22, 4); fs(g, "#6b3d1b", 1);
    if (!e.lit && e.wet >= 6) { g.beginPath(); g.ellipse(0, -2, 12, 3, 0, 0, 6.2832); g.fillStyle = "rgba(90,170,255,.75)"; g.fill(); }
    if (!e.lit) { g.fillStyle = "#bfe8ff"; g.font = "bold 10px sans-serif"; g.textAlign = "center"; g.globalAlpha = 0.6 + Math.sin(T * 3) * 0.3; g.fillText("❄", 0, -54 + Math.sin(T * 2) * 2); g.globalAlpha = 1; }
  }
  function spikes(g, e) {
    const n = Math.max(1, Math.round(e.w / 8)), sw = e.w / n;
    g.beginPath(); g.rect(-e.w / 2, -3, e.w, 3); fs(g, "#5b606e", 1);
    for (let i = 0; i < n; i++) {
      const x = -e.w / 2 + i * sw;
      g.beginPath(); g.moveTo(x + 0.5, -2.5); g.lineTo(x + sw / 2, -12); g.lineTo(x + sw - 0.5, -2.5); g.closePath(); fs(g, "#cfd5df", 1);
      g.beginPath(); g.moveTo(x + sw / 2, -12); g.lineTo(x + sw - 0.5, -2.5); g.lineTo(x + sw / 2, -2.5); g.fillStyle = "#98a0ae"; g.fill();
    }
  }

  // ---------------------------------------------------------------- dispatcher
  function entity(g, e, T) {
    g.save(); g.translate(e.x, e.y);
    if (e.t === "spikes") { spikes(g, e); g.restore(); return; }
    if (e.t === "chest") { chest(g, e, T); g.restore(); return; }
    if (e.t === "bomb") { bomb(g, e, T); g.restore(); return; }
    if (e.t === "crate") { crate(g, e, T); g.restore(); return; }
    if (e.t === "fire") { fireplace(g, e, T); g.restore(); return; }
    g.scale(e.dir || 1, 1);
    const hop = e.mood === "happy" && !e.dead ? -Math.abs(Math.sin(T * 9)) * 5 : 0;
    g.translate(0, hop);
    const lying = e.dead === "ko" || e.dead === "soak" || e.dead === "spike";
    if (lying) { g.translate(e.t === "wolf" ? 0 : 14, e.t === "wolf" ? 0 : -2); g.rotate(e.t === "wolf" ? Math.PI : -Math.PI / 2); if (e.t === "wolf") g.translate(0, 12); }
    if (e.dead === "squash") g.scale(1.35, 0.28);
    if (e.t === "hero") butler(g, e, T);
    else if (e.t === "lady") lady(g, e, T);
    else if (e.t === "burglar") crook(g, e, T, false);
    else if (e.t === "pirate") crook(g, e, T, true);
    else if (e.t === "wolf") wolf(g, e, T);
    else if (e.t === "cat") cat(g, e, T);
    g.restore();
    if (e.dead === "ko") { koStars(g, e.x + (e.dir || 1) * -10, e.y - 12, T); }
    if (e.dead === "soak" && ((T * 3) | 0) % 2) { circ(g, e.x - 4, e.y - 16, 1.6); g.fillStyle = "#8fd3ff"; g.fill(); }
    if (e.mood === "happy" && !e.dead && e.hearts) { const k = (T * 0.8) % 1; g.globalAlpha = 1 - k; heart(g, e.x + 10, e.y - 48 - k * 16, 3.6); g.globalAlpha = 1; }
  }

  // ---------------------------------------------------------------- chapters
  const CH = [
    { name: "Manor", sky: ["#2b1d4a", "#7b3a6a", "#f08a4b"], wall: "#a65a3c", mortar: "#6b3020", hi: "#c97a55", inside: "#33546f", stripe: "#2d4a63", ground: "#2d4a2c", accent: "#ffb347" },
    { name: "Garden", sky: ["#5fb4f0", "#9ed8f7", "#dff3ff"], wall: "#8c8466", mortar: "#5d5642", hi: "#b2aa88", inside: "#4b3424", stripe: "#3f2b1d", ground: "#6b4a2e", accent: "#7ad04a" },
    { name: "Lighthouse", sky: ["#14284a", "#3b4f88", "#ff9e6b"], wall: "#d9dde6", mortar: "#9aa3b5", hi: "#ffffff", inside: "#1d3550", stripe: "#1a2f47", ground: "#1d6a8a", accent: "#ff5a4a" }
  ];

  function backdrop(g, w, h, wx, ch, T) {
    const c = CH[ch];
    const yTop = wx(0, 30)[1], yBot = wx(0, 478)[1];
    const sky = g.createLinearGradient(0, 0, 0, ch === 1 ? yTop : h * 0.8);
    sky.addColorStop(0, c.sky[0]); sky.addColorStop(0.6, c.sky[1]); sky.addColorStop(1, c.sky[2]);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const s = wx(1, 0)[0] - wx(0, 0)[0];
    if (ch === 0) {
      // stars, moon, hills, lawn
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      g.fillStyle = "#fff"; for (let i = 0; i < 60; i++) { g.globalAlpha = 0.3 + rnd() * 0.7; g.fillRect(rnd() * w, rnd() * h * 0.45, 1.5, 1.5); } g.globalAlpha = 1;
      const [mx, my] = wx(262, -40); circ(g, mx, my, 16 * s); g.fillStyle = "#fff4cf"; g.fill(); circ(g, mx + 6 * s, my - 4 * s, 13 * s); g.fillStyle = c.sky[0]; g.globalAlpha = 0.0; g.fill(); g.globalAlpha = 1;
      g.fillStyle = "#43306a"; hill(g, w, h, yBot - 60 * s, 40 * s, 0.7);
      g.fillStyle = "#2f2350"; hill(g, w, h, yBot - 20 * s, 30 * s, 1.3);
      g.fillStyle = c.ground; g.fillRect(0, yBot - 2 * s, w, h);
      g.fillStyle = "#3d6b37"; g.fillRect(0, yBot - 2 * s, w, 5 * s);
      for (let x = 0; x < w; x += 9 * s) { g.fillStyle = "#4f8a45"; g.beginPath(); g.moveTo(x, yBot + 3 * s); g.lineTo(x + 3 * s, yBot - 5 * s); g.lineTo(x + 6 * s, yBot + 3 * s); g.fill(); }
    } else if (ch === 1) {
      const [sx, sy] = wx(40, -50); const rg = g.createRadialGradient(sx, sy, 4, sx, sy, 60 * s); rg.addColorStop(0, "#fffbe0"); rg.addColorStop(0.3, "#ffe680"); rg.addColorStop(1, "rgba(255,230,128,0)"); g.fillStyle = rg; g.fillRect(0, 0, w, yTop);
      g.fillStyle = "#fff"; cloud(g, ...wx(230, -60), s); cloud(g, ...wx(110, -100), s * 0.8);
      g.fillStyle = "#6ab64a"; hill(g, w, h, yTop - 18 * s, 16 * s, 1.1);
      // soil cross-section everywhere below the lawn
      const soil = g.createLinearGradient(0, yTop, 0, h); soil.addColorStop(0, "#7a5233"); soil.addColorStop(1, "#4d321f");
      g.fillStyle = soil; g.fillRect(0, yTop - 4 * s, w, h);
      let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 70; i++) { ell(g, rnd() * w, yTop + rnd() * (h - yTop), (2 + rnd() * 4) * s, (1.5 + rnd() * 2.5) * s); g.fillStyle = rnd() > 0.5 ? "#8b6040" : "#5e3d25"; g.fill(); }
      g.fillStyle = "#4fa83a"; g.fillRect(0, yTop - 8 * s, w, 9 * s);
      for (let x = 0; x < w; x += 7 * s) { g.fillStyle = "#62c447"; g.beginPath(); g.moveTo(x, yTop - 6 * s); g.lineTo(x + 3 * s, yTop - 14 * s); g.lineTo(x + 6 * s, yTop - 6 * s); g.fill(); }
      const fl = ["#ff5a7a", "#ffd21a", "#ffffff", "#c86bff"];
      for (let i = 0; i < 14; i++) { const fx = (i + 0.5) * w / 14 + Math.sin(i * 7) * 8, fy = yTop - (12 + (i % 3) * 3) * s; g.strokeStyle = "#2f7a2a"; g.lineWidth = 1.5; line(g, fx, fy, fx, yTop - 6 * s); circ(g, fx, fy, 3 * s); fs(g, fl[i % 4], 1); circ(g, fx, fy, 1.2 * s); g.fillStyle = "#ffb21a"; g.fill(); }
    } else {
      // sunset sea
      const [sx, sy] = wx(70, 520);
      const sun = g.createRadialGradient(sx, h * 0.62, 4, sx, h * 0.62, 90 * s); sun.addColorStop(0, "#fff0b0"); sun.addColorStop(0.25, "#ffb36b"); sun.addColorStop(1, "rgba(255,140,90,0)"); g.fillStyle = sun; g.fillRect(0, 0, w, h);
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.2 + rnd() * 0.6; g.fillRect(rnd() * w, rnd() * h * 0.3, 1.3, 1.3); } g.globalAlpha = 1;
      const seaY = yBot - 40 * s;
      const sea = g.createLinearGradient(0, seaY, 0, h); sea.addColorStop(0, "#2f7fae"); sea.addColorStop(1, "#0e3150"); g.fillStyle = sea; g.fillRect(0, seaY, w, h);
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5;
      for (let y = seaY + 8 * s; y < h; y += 14 * s) { g.beginPath(); for (let x = 0; x <= w; x += 6) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 2 * s); g.stroke(); }
      g.fillStyle = "#3a3f4f"; g.beginPath(); g.moveTo(...wx(-20, 520)); g.lineTo(...wx(0, 478)); g.lineTo(...wx(320, 476)); g.lineTo(...wx(345, 520)); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.fillStyle = "#545a6c"; for (let i = 0; i < 7; i++) { const [rx, ry] = wx(10 + i * 50, 490 + (i % 2) * 8); ell(g, rx, ry, 22 * s, 11 * s); g.fill(); }
      g.strokeStyle = "#e8eef8"; g.lineWidth = 1.4;
      for (const [gx, gy] of [[50, -60], [80, -80], [250, -30]]) { const [x, y] = wx(gx, gy); g.beginPath(); g.moveTo(x - 5 * s, y); g.quadraticCurveTo(x - 2 * s, y - 3 * s, x, y); g.quadraticCurveTo(x + 2 * s, y - 3 * s, x + 5 * s, y); g.stroke(); }
    }
  }
  function hill(g, w, h, y, amp, f) {
    g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y - Math.sin(x / w * Math.PI * f + 0.6) * amp); g.lineTo(w, h); g.closePath(); g.fill();
  }
  function cloud(g, x, y, s) { for (const [dx, dy, r] of [[0, 0, 12], [12, -5, 14], [26, 0, 11], [13, 4, 12]]) { circ(g, x + dx * s, y + dy * s, r * s); g.fill(); } }

  // roof / lantern above the tower (world coords)
  function topper(g, ch, T) {
    if (ch === 0) {
      g.beginPath(); g.rect(222, -40, 22, 50); fs(g, "#7b3a2a");
      g.beginPath(); g.moveTo(10, 32); g.lineTo(160, -58); g.lineTo(310, 32); g.closePath(); fs(g, "#3c3550", 2);
      g.save(); g.clip(); g.strokeStyle = "#2e2840"; g.lineWidth = 1;
      for (let y = -50; y < 32; y += 8) line(g, 0, y, 320, y);
      g.restore();
      g.beginPath(); g.rect(145, -22, 30, 26); fs(g, "#ffd77a"); g.strokeStyle = OL; g.lineWidth = 1.5; line(g, 160, -22, 160, 4); line(g, 145, -9, 175, -9);
    } else if (ch === 1) {
      // a little potting shed on the lawn
      g.beginPath(); g.rect(200, -24, 60, 48); fs(g, "#c98a45");
      g.strokeStyle = "#8a5a26"; g.lineWidth = 1; for (let x = 206; x < 260; x += 7) line(g, x, -23, x, 23);
      g.beginPath(); g.moveTo(192, -22); g.lineTo(230, -50); g.lineTo(268, -22); g.closePath(); fs(g, "#d6343a");
      g.beginPath(); g.rect(222, -2, 16, 26); fs(g, "#7a4a1e");
      g.beginPath(); g.rect(60, 4, 8, 22); fs(g, "#7a4a1e"); circ(g, 64, -10, 20); fs(g, "#4caf3a"); circ(g, 52, 0, 12); fs(g, "#58bd45"); circ(g, 76, -2, 13); fs(g, "#58bd45");
      circ(g, 58, -12, 3); fs(g, "#ff4b4b", 1); circ(g, 72, -6, 3); fs(g, "#ff4b4b", 1);
    } else {
      g.beginPath(); g.rect(110, -20, 100, 52); fs(g, "#c8303a");
      g.beginPath(); g.rect(122, -58, 76, 40); fs(g, "#28324a");
      const beam = 0.5 + Math.sin(T * 2) * 0.5;
      g.save(); g.globalAlpha = 0.25 + beam * 0.25; g.fillStyle = "#fff6b8";
      g.beginPath(); g.moveTo(160, -38); g.lineTo(-40, -90 + beam * 40); g.lineTo(-40, 10 - beam * 40); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(160, -38); g.lineTo(380, -90 + (1 - beam) * 40); g.lineTo(380, 10 - (1 - beam) * 40); g.closePath(); g.fill(); g.restore();
      circ(g, 160, -38, 14); g.fillStyle = "#fff6b8"; g.fill();
      g.strokeStyle = OL; g.lineWidth = 1.5; for (let x = 134; x < 198; x += 16) line(g, x, -58, x, -18);
      g.beginPath(); g.moveTo(114, -58); g.lineTo(160, -86); g.lineTo(206, -58); g.closePath(); fs(g, "#c8303a");
      g.beginPath(); g.rect(100, -20, 120, 6); fs(g, "#2a2f3a");
      for (let x = 104; x < 220; x += 10) { g.strokeStyle = "#2a2f3a"; g.lineWidth = 1.5; line(g, x, -20, x, -30); } line(g, 100, -30, 220, -30);
      g.beginPath(); g.rect(14, 26, 292, 8); fs(g, "#2a2f3a");
    }
  }

  // masonry fill for any path already set as the current clip
  function masonry(g, x0, y0, x1, y1, c, ch, outer) {
    g.fillStyle = c.wall; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (ch === 2 && outer) {
      g.fillStyle = "#d6343a"; for (let y = 30; y < 480; y += 64) g.fillRect(x0, y + 32, x1 - x0, 32);
    }
    g.strokeStyle = ch === 2 && outer ? "rgba(0,0,0,.18)" : c.mortar; g.lineWidth = 0.8;
    const bh = ch === 1 ? 9 : 6, bw = ch === 1 ? 15 : 12;
    for (let y = Math.floor(y0 / bh) * bh, r = 0; y < y1; y += bh, r++) {
      line(g, x0, y, x1, y);
      for (let x = Math.floor(x0 / bw) * bw + ((y / bh) % 2 ? bw / 2 : 0); x < x1; x += bw) line(g, x, y, x, y + bh);
    }
    if (ch === 1) { let seed = (x0 * 7 + y0 * 13) | 0 || 5; const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
      g.fillStyle = "rgba(80,150,60,.55)"; for (let i = 0; i < (x1 - x0) * (y1 - y0) / 300; i++) { circ(g, x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 1.5 + rnd() * 2); g.fill(); } }
  }

  // the whole static tower: interior, decorations, walls, ramps
  function tower(g, lv, ch, walls, ramps, free) {
    const c = CH[ch];
    // interior
    g.fillStyle = c.inside; g.fillRect(34, 42, 252, 424);
    if (ch === 0) { g.fillStyle = c.stripe; for (let x = 34; x < 286; x += 14) g.fillRect(x, 42, 6, 424);
      g.fillStyle = "rgba(255,220,160,.06)"; for (let x = 41; x < 286; x += 14) for (let y = 50; y < 466; y += 14) { circ(g, x, y, 1.6); g.fill(); } }
    else if (ch === 1) { let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) { ell(g, 34 + rnd() * 252, 42 + rnd() * 424, 1.5 + rnd() * 3, 1 + rnd() * 2); g.fillStyle = rnd() > 0.5 ? "#5b4030" : "#3d2a1c"; g.fill(); }
      g.strokeStyle = "#6b4a2e"; g.lineWidth = 1.4; for (let i = 0; i < 8; i++) { let x = 40 + rnd() * 240, y = 42; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 14; y += 6 + rnd() * 8; g.lineTo(x, y); } g.stroke(); } }
    else { g.fillStyle = c.stripe; for (let y = 42; y < 466; y += 18) g.fillRect(34, y, 252, 2); }
    // decorations in empty spots
    for (const [x, y] of free) deco(g, ch, x, y);
    // walls
    for (const w of walls) {
      g.save(); g.beginPath(); g.rect(w[0], w[1], w[2], w[3]); g.clip();
      masonry(g, w[0], w[1], w[0] + w[2], w[1] + w[3], c, ch, w[4]);
      g.restore();
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(w[0], w[1], w[2], 1.6);
      g.lineWidth = 1.6; g.strokeStyle = OL; g.strokeRect(w[0], w[1], w[2], w[3]);
    }
    for (const r of ramps) {
      const [ax, ay, bx, by, th] = r, ang = Math.atan2(by - ay, bx - ax), len = Math.hypot(bx - ax, by - ay);
      g.save(); g.translate(ax, ay); g.rotate(ang);
      g.beginPath(); g.roundRect(-th / 2, -th / 2, len + th, th, th / 2); g.save(); g.clip();
      masonry(g, -th, -th, len + th, th, c, ch, false); g.restore();
      g.lineWidth = 1.6; g.strokeStyle = OL; g.stroke(); g.restore();
    }
  }
  function deco(g, ch, x, y) {
    if (ch === 0) {
      g.beginPath(); g.rect(x - 13, y - 10, 26, 20); fs(g, "#c99a3a", 1.4);
      g.fillStyle = "#3f6e8a"; g.fillRect(x - 10, y - 7, 20, 14);
      g.fillStyle = "#6fa84f"; g.beginPath(); g.moveTo(x - 10, y + 7); g.lineTo(x - 3, y - 2); g.lineTo(x + 3, y + 4); g.lineTo(x + 7, y); g.lineTo(x + 10, y + 7); g.fill();
      circ(g, x + 5, y - 3, 2); g.fillStyle = "#ffe9a0"; g.fill();
    } else if (ch === 1) {
      g.globalAlpha = 0.8; ell(g, x, y, 7, 4); g.fillStyle = "#e9e0c8"; g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
      circ(g, x - 7, y - 2, 3); g.fill(); g.stroke(); circ(g, x + 7, y + 2, 3); g.fill(); g.stroke(); g.globalAlpha = 1;
    } else {
      circ(g, x, y, 10); fs(g, "#c9a24a", 2); circ(g, x, y, 7); const rg = g.createLinearGradient(x, y - 7, x, y + 7); rg.addColorStop(0, "#9fd6ff"); rg.addColorStop(1, "#2f7fae"); g.fillStyle = rg; g.fill();
      g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 4.5, -2.6, -1.6); g.stroke();
    }
  }

  return { CH, entity, backdrop, topper, tower, flames, heart, star, circ, ell, fs, line, limb, mix, OL, butler, lady, cat, crook, wolf };
})();
