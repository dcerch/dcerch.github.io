"use strict";
// "Rescue!" scenes: Barnaby is in a pickle, the player picks 1 of 3 items.
window.PinsRescue = (() => {
  const A = window.PinsArt, TAU = Math.PI * 2;
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const sfx = (n, ...a) => { try { AdKit.sfx[n](...a); } catch (e) { /* audio is optional */ } };
  let cv = null, g = null, raf = 0, api = null, S = null, W = 320, H = 560, sc = 1, last = 0;

  // ------------------------------------------------------------ drawing helpers
  function who(t, x, y, s, o = {}) {
    g.save(); g.translate(x, y); g.scale(s, s);
    A.entity(g, Object.assign({ t, x: 0, y: 0, dir: 1, seed: 1.3, w: 18, h: 38 }, o), S.T);
    g.restore();
  }
  function big(txt, x, y, col, k = 1, size = 30) {
    if (k <= 0) return;
    const s = 0.6 + 0.4 * Math.min(1, k * 4) + Math.max(0, 0.15 - Math.abs(k * 4 - 1) * 0.15);
    g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.06);
    g.font = `900 ${size}px "Trebuchet MS", system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = 6; g.strokeStyle = "#1b1c26"; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0);
    g.restore();
  }
  function rrect(x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function iceBlock(x, y, w, h, a) {
    g.save(); g.globalAlpha = a;
    rrect(x - w / 2, y - h, w, h, 6); g.fillStyle = "rgba(170,225,255,.62)"; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = "#e8f8ff"; g.stroke();
    g.beginPath(); g.moveTo(x - w / 2 + 7, y - h + 10); g.lineTo(x - w / 2 + 7, y - h + 34); g.moveTo(x - w / 2 + 13, y - h + 8); g.lineTo(x - w / 2 + 13, y - h + 18);
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 3; g.lineCap = "round"; g.stroke();
    g.restore();
  }
  function sky(c0, c1, c2) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c0); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fillRect(-10, -10, W + 20, H + 20);
  }
  function ground(col, top) {
    g.fillStyle = col; g.fillRect(-10, S.gy, W + 20, H - S.gy + 10);
    if (top) { g.fillStyle = top; g.fillRect(-10, S.gy, W + 20, 6); }
  }
  function glow(x, y, r, col, a) {
    if (a <= 0) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = Math.min(1, a); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
  }
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  function puffs(x, y, n, col, t, spread = 30) {
    if (t <= 0) return;
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = rnd(i, 1) * TAU, d = spread * t * (0.4 + rnd(i, 2)), r = 6 + rnd(i, 3) * 8 * (1 - t * 0.5);
      g.globalAlpha = Math.max(0, 1 - t); A.circ(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 - t * 20, r); g.fill();
    }
    g.globalAlpha = 1;
  }
  function splash(x, y, t, col = "#bfe6ff") {
    if (t < 0 || t > 1) return;
    g.fillStyle = col;
    for (let i = 0; i < 12; i++) {
      const a = Math.PI + (i / 11) * Math.PI, v = 50 + rnd(i, 5) * 60;
      A.circ(g, x + Math.cos(a) * v * t, y + Math.sin(a) * v * t + 160 * t * t, 3.4 * (1 - t) + 1); g.fill();
    }
  }
  function emoji(ch, x, y, size, rot = 0) {
    g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#000"; g.fillText(ch, 0, 0); g.restore();
  }

  // ------------------------------------------------------------ the six scenes
  const SCENES = [
    { // 0 · freezing
      sub: "Barnaby is freezing in the snow! What will save him?",
      opts: [{ icon: "🍦", label: "Ice cream" }, { icon: "🔥", label: "Campfire" }, { icon: "🌀", label: "Big fan" }], good: 1,
      fails: [{ title: "BRAIN FREEZE!", sub: "Ice cream in a blizzard? Bold choice.", emoji: "🥶" }, null, { title: "BRRRR… FAIL!", sub: "Barnaby got blown away like a popsicle.", emoji: "🌬️" }],
      draw(st) {
        const { gy, T, pick, k } = st;
        sky("#0b1633", "#28457a", "#7aa0cf");
        g.fillStyle = "#1c3358";
        for (let i = 0; i < 7; i++) { const x = i * 52 - 10 + (i % 2) * 14, h = 60 + (i % 3) * 22; g.beginPath(); g.moveTo(x - 22, gy + 4); g.lineTo(x, gy - h); g.lineTo(x + 22, gy + 4); g.fill(); }
        ground("#e8f2ff", "#ffffff");
        g.fillStyle = "#cfe1f7"; for (let i = 0; i < 6; i++) { A.ell(g, 30 + i * 55, gy + 10, 28, 7); g.fill(); }
        const fan = pick === 2, wind = fan ? ease(k * 2) : 0;
        g.fillStyle = "#fff";
        for (let i = 0; i < 70; i++) {
          const sp = 20 + rnd(i, 1) * 30, y = (rnd(i, 2) * H + T * sp) % H;
          let x = (rnd(i, 3) * W + Math.sin(T * 1.5 + i) * 8 - wind * T * 260 * (0.6 + rnd(i, 4))) % W; if (x < 0) x += W;
          A.circ(g, x, y, 1.2 + rnd(i, 5) * 1.8); g.fill();
        }
        const warm = pick === 1 ? ease(k * 1.3) : 0;
        if (pick === 1) {
          const fx = 104, fy = gy + 2, s = ease(k * 3);
          glow(fx, fy - 20, 170, "rgba(255,170,60,.85)", warm * 0.7);
          g.save(); g.translate(fx, fy); g.scale(s, s);
          A.limb(g, -16, -2, 16, -6, 7, "#7a4a28"); A.limb(g, -16, -6, 16, -1, 7, "#8a5a32");
          A.flames(g, 0, -6, 34, T, 2.4); g.restore();
        }
        let bx = 182; const by = gy + 2;
        const frozen = (pick === 0 || pick === 2) ? ease((k - 0.9) * 1.6) : 0;
        if (pick === 2 && k > 1.7) bx -= (k - 1.7) * (k - 1.7) * 220;
        const shiver = warm < 0.8 && frozen < 0.5 ? Math.sin(T * 70) * 1.3 : 0;
        const happy = pick === 1 && k > 0.7;
        who("hero", bx + shiver, by, 2.1, { mood: happy ? "happy" : "worry", hearts: happy, dir: -1 });
        if (!happy && frozen < 0.5) { // icicle nose & breath
          g.fillStyle = "#dff4ff"; g.beginPath(); g.moveTo(bx - 12, by - 64); g.lineTo(bx - 8, by - 64); g.lineTo(bx - 10, by - 54); g.fill();
          const b = (T * 0.8) % 1; g.globalAlpha = 0.6 * (1 - b); g.fillStyle = "#fff"; A.circ(g, bx - 18 - b * 16, by - 64 - b * 8, 4 + b * 6); g.fill(); g.globalAlpha = 1;
        }
        if (pick === 0) {
          const a = cl(1 - (k - 0.9) * 3, 0, 1);
          if (a > 0) { g.globalAlpha = a; emoji("🍦", bx - 22, by - 50 + Math.sin(T * 8) * 2, 26, -0.3); g.globalAlpha = 1; }
        }
        if (pick === 2) {
          g.save(); g.translate(290, gy - 34);
          A.limb(g, 0, 0, 0, 34, 5, "#5a6170"); A.circ(g, 0, 0, 22); A.fs(g, "rgba(220,230,245,.35)", 2);
          for (let i = 0; i < 4; i++) { g.save(); g.rotate(T * 30 * wind + i * TAU / 4); A.ell(g, 0, -10, 5, 10); A.fs(g, "#8fd3ff", 1); g.restore(); }
          A.circ(g, 0, 0, 4); A.fs(g, "#5a6170", 1); g.restore();
          g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2; g.lineCap = "round";
          for (let i = 0; i < 6; i++) { const y = gy - 20 - i * 14, x = 260 - ((T * 400 + i * 70) % 300); A.line(g, x, y, x - 30, y); }
        }
        if (frozen > 0) iceBlock(bx, by + 2, 58, 92, frozen);
        if (pick < 0) big("BRRR!", 182 + Math.sin(T * 30) * 2, gy - 120, "#cfeaff", 1, 26);
        if (happy) big("TOASTY!", 160, gy - 130, "#ffd23a", k - 0.7);
        if (frozen > 0.6) big(pick === 0 ? "BRAIN FREEZE!" : "FROZEN!", 160, gy - 130, "#8fd3ff", k - 1.4);
      }
    },
    { // 1 · flooding room
      sub: "The pipe burst and the room is flooding! Help Barnaby!",
      opts: [{ icon: "🧽", label: "Sponge" }, { icon: "🚿", label: "Shower" }, { icon: "🛶", label: "Boat" }], good: 2,
      fails: [{ title: "GLUB GLUB!", sub: "One sponge versus one flood. The flood won.", emoji: "💦" }, { title: "EVEN WETTER!", sub: "A shower. In a flood. Really?", emoji: "🚿" }, null],
      draw(st) {
        const { gy, T, pick, k } = st;
        g.fillStyle = "#6d4f86"; g.fillRect(-10, -10, W + 20, H + 20);
        g.fillStyle = "#7b5b95"; for (let x = 0; x < W; x += 28) g.fillRect(x, 0, 14, gy);
        g.fillStyle = "#3a2a2a"; g.fillRect(-10, gy, W + 20, H);
        g.fillStyle = "#86603a"; g.fillRect(-10, gy, W + 20, 10);
        const wy = gy - 150; // window
        g.fillStyle = "#1b2540"; g.fillRect(212, wy, 70, 80); g.strokeStyle = "#e8d6b8"; g.lineWidth = 5; g.strokeRect(212, wy, 70, 80); A.line(g, 247, wy, 247, wy + 80);
        g.fillStyle = "#fff6c8"; A.circ(g, 230, wy + 22, 8); g.fill();
        // leaking pipe
        g.fillStyle = "#9aa3b5"; g.fillRect(-10, gy - 210, 70, 14); A.circ(g, 60, gy - 203, 9); A.fs(g, "#7d8598", 1.5);
        g.strokeStyle = "#7cc8ff"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(64, gy - 200);
        g.quadraticCurveTo(80, gy - 180, 84 + Math.sin(T * 20) * 2, gy - 20); g.stroke();
        let rise = Math.min(34, st.T0 * 9);
        const boat = pick === 2, sponge = pick === 0, shower = pick === 1;
        if (pick >= 0) rise += (boat ? 90 : shower ? 150 : 140) * ease(k / (shower ? 1.6 : 2.2));
        const sy = gy - rise;
        // stool
        g.fillStyle = "#8a5a32"; g.fillRect(150, gy - 26, 40, 7); g.fillRect(154, gy - 20, 6, 20); g.fillRect(180, gy - 20, 6, 20);
        const bx = 170; let by = gy - 26;
        if (boat) {
          const bob = Math.sin(T * 3) * 2, boatY = Math.min(gy - 4, sy + 6) + bob, show = ease(k * 3);
          by = Math.min(by, boatY - 14);
          g.save(); g.translate(bx, boatY); g.scale(show, show);
          g.beginPath(); g.moveTo(-46, -18); g.lineTo(46, -18); g.quadraticCurveTo(40, 6, 20, 8); g.lineTo(-20, 8); g.quadraticCurveTo(-40, 6, -46, -18); A.fs(g, "#c0622d", 2);
          g.fillStyle = "#ffd2a0"; g.fillRect(-42, -18, 84, 4); g.restore();
        }
        const under = (sponge || shower) && sy < by - 70;
        who("hero", bx, by, 2.1, { mood: boat && k > 0.8 ? "happy" : "worry", hearts: boat && k > 1, dir: -1 });
        if (sponge) {
          const s = 1 + ease(k) * 1.6;
          g.save(); g.translate(bx - 24, by - 38); g.scale(s, s); rrect(-8, -6, 16, 12, 3); A.fs(g, "#ffe14a", 1.2);
          g.fillStyle = "#d9b52a"; for (let i = 0; i < 4; i++) { A.circ(g, -4 + (i % 2) * 7, -2 + (i >> 1) * 4, 1.2); g.fill(); } g.restore();
        }
        if (shower) {
          const hx = bx, hy = Math.max(70, gy - 250);
          g.fillStyle = "#c9ced8"; g.fillRect(hx - 2, hy - 30, 4, 30); A.ell(g, hx, hy + 2, 16, 6); A.fs(g, "#aab2c0", 1.5);
          g.strokeStyle = "rgba(140,210,255,.8)"; g.lineWidth = 2;
          for (let i = -3; i <= 3; i++) { const o = ((T * 300) + i * 37) % 40; A.line(g, hx + i * 4, hy + 8 + o, hx + i * 6, hy + 30 + o); }
          g.globalAlpha = 0.5; g.fillStyle = "#8fd3ff"; g.fillRect(hx - 18, hy + 8, 36, Math.max(0, sy - hy - 8)); g.globalAlpha = 1;
        }
        // water
        const gr = g.createLinearGradient(0, sy, 0, gy + 10); gr.addColorStop(0, "rgba(80,170,240,.78)"); gr.addColorStop(1, "rgba(30,90,180,.9)");
        g.fillStyle = gr; g.beginPath(); g.moveTo(-10, gy + 12);
        for (let x = -10; x <= W + 10; x += 10) g.lineTo(x, sy + Math.sin(x * 0.08 + T * 4) * 2.5);
        g.lineTo(W + 10, gy + 12); g.fill();
        g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 2; g.beginPath();
        for (let x = -10; x <= W + 10; x += 10) g.lineTo(x, sy + Math.sin(x * 0.08 + T * 4) * 2.5); g.stroke();
        if (boat && k > 0.6) emoji("🦆", 92 + Math.sin(T) * 10, sy - 6 + Math.sin(T * 3 + 1) * 2, 20);
        if (under) {
          g.fillStyle = "rgba(255,255,255,.8)";
          for (let i = 0; i < 6; i++) { const t = (T * 0.9 + i / 6) % 1; A.circ(g, bx - 8 + Math.sin(t * 10 + i) * 5, by - 70 - t * 60, 2 + i % 3); g.fill(); }
          big("GLUB!", 160, Math.max(90, sy - 30), "#bfe6ff", k - 1.3);
        }
        if (pick < 0) big("HELP!", 230, gy - 180, "#ffe14a", 1, 24);
        if (boat) big("AHOY!", 160, Math.max(90, sy - 110), "#ffd23a", k - 1);
      }
    },
    { // 2 · house fire
      sub: "The parlour is on fire! Quick, hand Barnaby something!",
      opts: [{ icon: "🪵", label: "Firewood" }, { icon: "🧯", label: "Extinguisher" }, { icon: "🛢️", label: "Oil barrel" }], good: 1,
      fails: [{ title: "Barnaby is toast", sub: "Feeding the fire was not the plan.", emoji: "🔥" }, null, { title: "KA-BOOM!", sub: "Never bring oil to a fire fight.", emoji: "💥" }],
      draw(st) {
        const { gy, T, pick, k } = st;
        g.fillStyle = "#4a2230"; g.fillRect(-10, -10, W + 20, H + 20);
        g.fillStyle = "#57283a"; for (let x = 0; x < W; x += 30) g.fillRect(x, 0, 15, gy);
        g.fillStyle = "#2b1a16"; g.fillRect(-10, gy, W + 20, H);
        g.fillStyle = "#6b4228"; g.fillRect(-10, gy, W + 20, 9);
        // portrait
        g.fillStyle = "#c9a227"; g.fillRect(124, gy - 190, 72, 56); g.fillStyle = "#2d4a63"; g.fillRect(130, gy - 184, 60, 44);
        g.fillStyle = "#ffd2a6"; A.circ(g, 160, gy - 166, 9); g.fill(); g.fillStyle = "#22263a"; g.fillRect(150, gy - 157, 20, 17);
        let fireS = Math.min(1, 0.6 + st.T0 * 0.15);
        if (pick === 1) fireS *= 1 - ease((k - 0.3) / 1.3);
        if (pick === 0) fireS *= 1 + ease((k - 0.4) * 1.5) * 1.6;
        const boom = pick === 2 && k > 1.05, charred = (pick === 0 && k > 1.2) || boom;
        if (fireS > 0.02) {
          glow(160, gy - 30, 240, "rgba(255,120,40,.8)", 0.55 * Math.min(1, fireS));
          for (const [x, w] of [[40, 70], [280, 70], [104, 40], [228, 40]]) A.flames(g, x, gy + 2, w * Math.min(1.5, fireS), T + x, 3.2 * fireS);
        }
        g.fillStyle = "rgba(30,20,25,.35)"; for (let i = 0; i < 6; i++) { A.ell(g, (i * 70 + T * 14) % (W + 60) - 30, 40 + (i % 2) * 18, 50, 18); g.fill(); }
        const bx = 160, by = gy + 2;
        who("hero", bx, by, 2.1, { mood: pick === 1 && k > 1.3 ? "happy" : "worry", dead: charred ? "burn" : null, hearts: pick === 1 && k > 1.6 });
        if (pick === 1) {
          g.save(); g.translate(bx + 22, by - 40); rrect(-6, -14, 12, 26, 4); A.fs(g, "#e0322e", 1.5); g.fillStyle = "#333"; g.fillRect(-3, -19, 6, 6); g.restore();
          if (k < 1.7) {
            g.fillStyle = "#f4f8ff";
            for (let i = 0; i < 26; i++) {
              const t = (T * 2 + i / 26) % 1, side = (Math.floor(T * 1.4) % 2) ? 1 : -1;
              A.circ(g, bx + 26 + side * t * 120, by - 52 + t * 40 + Math.sin(i * 3) * 8 * t, 4 + t * 6); g.fill();
            }
          }
          if (k > 1.3) { g.fillStyle = "#f4f8ff"; for (let i = 0; i < 9; i++) { A.ell(g, 20 + i * 35, gy + 2, 22, 7); g.fill(); } }
        }
        if (pick === 0 && k < 0.9) {
          const t = ease(k / 0.6); emoji("🪵", bx + 30 + t * 60, by - 50 + t * 40, 26, t * 3);
        }
        if (pick === 2) {
          const t = Math.min(1, k / 1.05);
          if (!boom) emoji("🛢️", 330 - t * 120, gy - 16, 34, -t * 6);
          if (boom) {
            const b = k - 1.05;
            if (b < 0.25) { g.fillStyle = `rgba(255,255,220,${1 - b * 4})`; g.fillRect(-10, -10, W + 20, H + 20); }
            puffs(210, gy - 30, 16, "#ff9a3a", Math.min(1, b * 1.2), 90);
            puffs(210, gy - 30, 12, "#444", Math.min(1, b * 0.8), 70);
          }
        }
        if (charred) { g.fillStyle = "rgba(90,90,90,.6)"; for (let i = 0; i < 4; i++) { const t = (T * 0.7 + i / 4) % 1; A.circ(g, bx + Math.sin(t * 8) * 6, by - 84 - t * 40, 4 + t * 8); g.fill(); } }
        if (pick < 0) big("HOT HOT HOT!", 160, gy - 240, "#ffb21a", 1, 24);
        if (pick === 1) big("PHEW!", 160, gy - 240, "#8fd3ff", k - 1.4);
        if (boom) big("KA-BOOM!", 160, gy - 240, "#ff5a3a", k - 1.05);
        if (pick === 0 && k > 1.2) big("TOO HOT!", 160, gy - 240, "#ff5a3a", k - 1.2);
      }
    },
    { // 3 · shark under the raft
      sub: "A shark is circling Barnaby's raft! What should he use?",
      opts: [{ icon: "🎣", label: "Fishing rod" }, { icon: "🥽", label: "Goggles" }, { icon: "🍖", label: "Big ham" }], good: 2,
      fails: [{ title: "WRONG CATCH!", sub: "The fish was bigger than the fisherman.", emoji: "🦈" }, { title: "CHOMP!", sub: "Barnaby got a really close look at the shark.", emoji: "🦈" }, null],
      draw(st) {
        const { gy, T, pick, k } = st;
        sky("#5bb7ff", "#a7dcff", "#e9f7ff");
        g.fillStyle = "#fff6c0"; A.circ(g, 262, 80, 22); g.fill(); glow(262, 80, 70, "rgba(255,240,170,.9)", 0.6);
        g.fillStyle = "#fff"; for (const [x, y] of [[50, 90], [180, 60]]) { for (const [dx, dy, r] of [[0, 0, 12], [14, -6, 14], [28, 0, 11]]) { A.circ(g, x + dx, y + dy, r); g.fill(); } }
        const sea = gy - 30;
        const seaG = g.createLinearGradient(0, sea, 0, H); seaG.addColorStop(0, "#2a8fd6"); seaG.addColorStop(1, "#0b3b73");
        const wave = (x, t) => sea + Math.sin(x * 0.06 + t * 2) * 3;
        let fx = 160 + Math.cos(T * 1.6) * 110, front = Math.sin(T * 1.6) > 0, fdir = -Math.sign(Math.sin(T * 1.6)) || 1;
        const ham = pick === 2, rod = pick === 0, gog = pick === 1;
        if (ham && k > 0.8) { const t = k - 0.8; fx = 300 + t * 160; fdir = 1; front = true; }
        if (rod && k > 0.4) { const t = ease((k - 0.4) / 0.6); fx = 160 + Math.cos(T * 1.6) * 110 * (1 - t) + 70 * t; fdir = -1; front = true; }
        const drawFin = () => {
          g.save(); g.translate(fx, wave(fx, T) + 4); g.scale(fdir, 1);
          g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(-4, -8, 2, -30); g.quadraticCurveTo(8, -12, 16, 0); g.closePath(); A.fs(g, "#7d8598", 1.6);
          g.restore();
        };
        g.fillStyle = seaG; g.beginPath(); g.moveTo(-10, H + 10); for (let x = -10; x <= W + 10; x += 8) g.lineTo(x, wave(x, T)); g.lineTo(W + 10, H + 10); g.fill();
        if (!front) drawFin();
        const rb = Math.sin(T * 2.2) * 2.5;
        let bx = 160, by = sea + rb, rot = 0, sunk = false;
        if (gog && k > 0.5) { const t = Math.min(1, (k - 0.5) / 0.6); bx = 160 + t * 70; by = sea - 50 * Math.sin(t * Math.PI) + t * 60; rot = t * 2.4; sunk = t >= 1; }
        if (rod && k > 1.0) { const t = Math.min(1, (k - 1.0) / 0.5); bx = 160 + t * 50; by = sea - 30 * Math.sin(t * Math.PI) + t * 60; rot = t * 1.8; sunk = t >= 1; }
        g.save(); g.translate(160, sea + rb);
        for (let i = -2; i <= 2; i++) { rrect(i * 14 - 7, -6, 14, 12, 5); A.fs(g, i % 2 ? "#a8743f" : "#bf8a4f", 1.3); }
        g.restore();
        const face = fx > 160 ? 1 : -1;
        if (!sunk) {
          g.save(); g.translate(bx, by - 4); g.rotate(rot); g.translate(-bx, -(by - 4));
          who("hero", bx, by - 4, 2.1, { mood: ham && k > 1.2 ? "happy" : "worry", hearts: ham && k > 1.4, dir: face });
          if (gog && k > 0.15) { g.lineWidth = 2; g.strokeStyle = "#1b1c26"; for (const dx of [4, 13]) { A.circ(g, bx + dx * face, by - 83, 5.5); g.fillStyle = "rgba(120,220,255,.6)"; g.fill(); g.stroke(); } }
          g.restore();
        }
        if (rod && k > 0.1 && k < 1.2) {
          g.strokeStyle = "#4a3020"; g.lineWidth = 3; g.lineCap = "round"; A.line(g, bx + 14, by - 50, bx + 40, by - 100);
          g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1; g.beginPath(); g.moveTo(bx + 40, by - 100); g.quadraticCurveTo(bx + 60, by - 60, fx, wave(fx, T)); g.stroke();
        }
        if (ham && k < 1.4) {
          const t = Math.min(1, k / 0.8);
          if (t < 1) emoji("🍖", 160 + t * 150, sea - 70 - Math.sin(t * Math.PI) * 120 + t * 60, 28, t * 8);
          splash(305, sea, (k - 0.8) / 0.6);
        }
        if (front) drawFin();
        if (sunk) {
          splash(bx, sea, (k - (gog ? 1.1 : 1.5)) / 0.6);
          const jt = k - (gog ? 1.4 : 1.6);
          if (jt > 0) {
            const up = Math.min(1, jt * 3), jy = sea + 10 - up * 70;
            g.save(); g.translate(bx, jy);
            g.beginPath(); g.ellipse(0, 30, 52, 50, 0, Math.PI, 0); A.fs(g, "#7d8598", 2);
            g.beginPath(); g.ellipse(0, 30, 40, 36 * (0.6 + 0.4 * Math.abs(Math.sin(jt * 8))), 0, Math.PI, 0); A.fs(g, "#6a1020", 1.5);
            g.fillStyle = "#fff"; for (let i = 0; i < 7; i++) { const x = -34 + i * 10; g.beginPath(); g.moveTo(x, 30 - Math.sqrt(Math.max(0, 1 - (x / 40) ** 2)) * 30); g.lineTo(x + 5, 16 - (1 - Math.abs(x + 5) / 40) * 10); g.lineTo(x + 10, 30 - Math.sqrt(Math.max(0, 1 - ((x + 10) / 40) ** 2)) * 30); g.fill(); }
            g.fillStyle = "#111"; A.circ(g, -30, -4, 4); g.fill(); A.circ(g, 30, -4, 4); g.fill();
            g.restore();
            g.fillStyle = seaG; g.fillRect(-10, sea + 30, W + 20, H);
            big("CHOMP!", 160, sea - 170, "#ff5a3a", jt);
          }
        }
        if (pick < 0) big("EEK!", 160, sea - 150, "#ffe14a", 1, 26);
        if (ham) big("GO FETCH!", 160, sea - 170, "#ffd23a", k - 1.1);
      }
    },
    { // 4 · collapsing floor
      sub: "The old floor is crumbling under Barnaby! Pick one:",
      opts: [{ icon: "🎈", label: "Balloons" }, { icon: "🏋️", label: "Dumbbell" }, { icon: "🍔", label: "Burger" }], good: 0,
      fails: [null, { title: "HEAVY LIFTING!", sub: "Barnaby pumped iron… straight through the floor.", emoji: "🏋️" }, { title: "SNACK ATTACK!", sub: "That extra burger was the last straw.", emoji: "🍔" }],
      draw(st) {
        const { gy, T, pick, k } = st;
        g.fillStyle = "#3b2c3e"; g.fillRect(-10, -10, W + 20, H + 20);
        g.fillStyle = "#463449"; for (let x = 0; x < W; x += 34) g.fillRect(x, 0, 17, gy);
        const pit = g.createLinearGradient(0, gy, 0, H); pit.addColorStop(0, "#1a1220"); pit.addColorStop(1, "#050308"); g.fillStyle = pit; g.fillRect(-10, gy, W + 20, H);
        g.fillStyle = "#86603a"; g.fillRect(-10, gy, 70, 14); g.fillRect(270, gy, 60, 14);
        g.fillStyle = "#5a3d24"; g.fillRect(-10, gy + 14, 70, 4); g.fillRect(270, gy + 14, 60, 4);
        const brk = pick === 0 ? 0.7 : pick > 0 ? 0.75 : 99;
        for (let i = 0; i < 6; i++) {
          const x = 60 + i * 35, t = k - brk - i * 0.04, fall = pick >= 0 && t > 0 ? t : 0;
          g.save(); g.translate(x + 17, gy + 7 + fall * fall * 500 + (pick < 0 ? Math.sin(T * 20 + i) * 0.6 : 0)); g.rotate(fall * (i % 2 ? 2 : -2));
          g.fillStyle = i % 2 ? "#8a6238" : "#7a5430"; g.fillRect(-17, -7, 34, 14); g.strokeStyle = "#3a2410"; g.lineWidth = 1.5; g.strokeRect(-17, -7, 34, 14);
          if (i === 2 || i === 4) { g.strokeStyle = "#1b1c26"; A.line(g, -4, -7, 2, 0); A.line(g, 2, 0, -2, 7); }
          g.restore();
        }
        g.fillStyle = "#a07a50";
        for (let i = 0; i < 8; i++) { const t = (T * 0.8 + i / 8) % 1; A.circ(g, 70 + rnd(i, 1) * 180, gy + 18 + t * 160, 2); g.fill(); }
        const bx = 160; let by = gy, sx = 1;
        if (pick === 0) by -= ease((k - 0.3) / 1.6) * 170;
        if (pick > 0 && k > brk) { const t = k - brk; by += t * t * 520; }
        if (pick === 2) sx = 1 + ease(k / 0.6) * 0.6;
        if (pick === 0) {
          const s = ease(k * 3);
          for (let i = 0; i < 5; i++) {
            const ax = bx - 30 + i * 15 + Math.sin(T * 2 + i) * 3, ay = by - 140 - (i % 2) * 18;
            g.strokeStyle = "#ddd"; g.lineWidth = 1; A.line(g, bx + 10, by - 44, ax, ay + 14 * s);
            A.ell(g, ax, ay, 11 * s, 14 * s); A.fs(g, ["#ff4a6a", "#ffd23a", "#4ad0ff", "#7ad04a", "#c86bff"][i], 1.4);
          }
        }
        g.save(); g.translate(bx, by); g.scale(sx, 1); g.translate(-bx, -by);
        who("hero", bx, by, 2.1, { mood: pick === 0 && k > 0.8 ? "happy" : "worry", hearts: pick === 0 && k > 1, dir: -1 });
        g.restore();
        if (pick === 1 && k > 0.05) {
          const lift = Math.abs(Math.sin(Math.min(k, brk) * 8)) * 16;
          g.save(); g.translate(bx, by - 86 - lift); g.strokeStyle = "#333"; g.lineWidth = 4; A.line(g, -30, 0, 30, 0);
          for (const s of [-1, 1]) { rrect(s * 30 - 5, -11, 10, 22, 2); A.fs(g, "#444", 1.2); } g.restore();
        }
        if (pick === 2 && k < 0.6) emoji("🍔", bx - 24, by - 54, 26);
        if (pick > 0 && k > brk + 0.2) big(pick === 1 ? "CRACK!" : "OOPS!", 160, gy - 120, "#ff5a3a", k - brk - 0.2);
        if (pick < 0) big("CREAK…", 160, gy - 140, "#e8d6b8", 1, 24);
        if (pick === 0) big("UP, UP!", 160, Math.max(110, gy - 300), "#ffd23a", k - 1.2);
      }
    },
    { // 5 · falling piano
      sub: "The piano movers slipped! Get Barnaby out of the way!",
      opts: [{ icon: "🪑", label: "A chair" }, { icon: "📸", label: "Camera" }, { icon: "🛹", label: "Skateboard" }], good: 2,
      fails: [{ title: "SQUASHED!", sub: "Taking a seat was not the move.", emoji: "🎹" }, { title: "LAST SELFIE!", sub: "Great photo though.", emoji: "📸" }, null],
      draw(st) {
        const { gy, T, pick, k } = st;
        sky("#ffb47a", "#ffd9a8", "#fff1d6");
        const bc = ["#8a5a72", "#6b4a7a", "#9a6a5a"];
        for (let i = 0; i < 5; i++) {
          const x = -20 + i * 72, h = gy - 40 - (i % 2) * 50;
          g.fillStyle = bc[i % 3]; g.fillRect(x, gy - h, 66, h);
          g.fillStyle = "#ffe9a8"; for (let r = 0; r < 12; r++) for (let c = 0; c < 3; c++) if ((r + c + i) % 3 && gy - h + 14 + r * 30 < gy - 20) g.fillRect(x + 8 + c * 20, gy - h + 14 + r * 30, 10, 14);
        }
        g.fillStyle = "#555a66"; g.fillRect(-10, gy, W + 20, H); g.fillStyle = "#9aa3b5"; g.fillRect(-10, gy, W + 20, 8);
        const top = Math.max(70, gy - 300);
        g.fillStyle = "#3a3f5c"; g.fillRect(100, top - 10, 140, 10); A.circ(g, 160, top, 7); A.fs(g, "#888", 1.2);
        const fallT = pick === 2 ? k - 0.75 : pick >= 0 ? k - 0.8 : -1;
        const py0 = top + 80, sway = pick < 0 ? Math.sin(T * 2.4) * 0.06 : 0;
        const land = gy - 2, pyFall = fallT > 0 ? Math.min(land, py0 + 900 * fallT * fallT) : py0, landed = pyFall >= land;
        g.strokeStyle = "#c9a36a"; g.lineWidth = 3; g.beginPath(); g.moveTo(160, top);
        if (fallT <= 0) { g.lineTo(160 + Math.sin(sway) * 80, py0 - 52); g.stroke(); }
        else { g.lineTo(160, top + 40); g.stroke(); g.beginPath(); g.moveTo(160, pyFall - 52); g.lineTo(158, pyFall - 80); g.stroke(); }
        let bx = 160, by = gy + 2;
        const squash = (pick === 0 || pick === 1) && landed, sitting = pick === 0 && k > 0.3;
        if (pick === 2) { const t = cl((k - 0.35) / 0.9, 0, 1); bx = 160 + ease(t) * 110; }
        const piano = () => {
          g.save(); g.translate(160 + (fallT <= 0 ? Math.sin(sway) * 80 : 0), pyFall); g.rotate(fallT <= 0 ? sway * 0.5 : 0);
          rrect(-46, -52, 92, 44, 6); A.fs(g, "#1e1b26", 2);
          g.fillStyle = "#3a3448"; g.fillRect(-40, -48, 80, 10);
          g.fillStyle = "#fff"; g.fillRect(-40, -26, 80, 9); g.fillStyle = "#111"; for (let i = 0; i < 9; i++) if (i % 3 !== 2) g.fillRect(-36 + i * 9, -26, 4, 5);
          g.fillStyle = "#1e1b26"; g.fillRect(-40, -8, 6, 8); g.fillRect(34, -8, 6, 8);
          g.restore();
        };
        if (sitting) { g.fillStyle = "#b07a45"; g.fillRect(bx - 14, by - 22, 30, 6); g.fillRect(bx - 12, by - 16, 4, 16); g.fillRect(bx + 10, by - 16, 4, 16); g.fillRect(bx - 16, by - 50, 4, 30); }
        if (pick === 2) { const s = ease(k * 3); g.save(); g.translate(bx, by - 2); g.scale(s, s); rrect(-22, -6, 44, 6, 3); A.fs(g, "#ff5a3a", 1.4); g.fillStyle = "#333"; for (const x of [-14, 14]) { A.circ(g, x, 2, 4); g.fill(); } g.restore(); by -= 8 * s; }
        if (!squash) who("hero", bx, by - (sitting ? 10 : 0), 2.1, { mood: pick === 2 && landed ? "happy" : "worry", hearts: pick === 2 && landed, dir: pick === 2 && !landed ? 1 : -1 });
        else who("hero", bx, by, 2.1, { dead: "squash" });
        if (pick === 1 && k > 0.1 && !landed) { emoji("📸", bx - 22, by - 52, 22); const f = (k - 0.45); if (f > 0 && f < 0.2) { g.fillStyle = `rgba(255,255,255,${1 - f * 5})`; g.fillRect(-10, -10, W + 20, H + 20); } }
        piano();
        if (landed) {
          const t = fallT - Math.sqrt((land - py0) / 900);
          puffs(160, gy - 10, 12, "#d8cbb8", Math.min(1, t * 1.5), 60);
          g.fillStyle = "#1b1c26"; g.font = "bold 22px serif"; g.textAlign = "center";
          for (let i = 0; i < 4; i++) { const a = t * 1.2; g.globalAlpha = Math.max(0, 1 - a); g.fillText(i % 2 ? "♪" : "♫", 160 + (i - 1.5) * 34 * (1 + a), gy - 70 - a * 60 - i * 4); } g.globalAlpha = 1;
          big(pick === 2 ? "RAD!" : "PLONK!", 160, Math.max(110, gy - 200), pick === 2 ? "#ffd23a" : "#ff5a3a", t);
        }
        if (pick < 0) big("LOOK OUT!", 160, gy - 120, "#ff5a3a", 1, 24);
      }
    }
  ];

  // ------------------------------------------------------------ flow
  function resize() {
    if (!cv) return;
    const r = AdKit.view.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    sc = w / 320; W = 320; H = h / sc;
    g.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
    if (S) S.gy = Math.round(Math.min(H * 0.6, H - 250));
  }
  // one-shot sound cues for the outcome animations
  function cue() {
    const sc0 = SCENES[S.i], ok = S.pick === sc0.good, k = S.k;
    const at = (key, t, fn) => { if (k >= t && !S.q[key]) { S.q[key] = 1; fn(); } };
    at("pop", 0, () => sfx("pop"));
    if (S.i === 0) { if (ok) at("f", 0.2, () => sfx("sizzle")); else at("ice", 1.0, () => sfx("tone", 1400, 0.3, "triangle", 0.2, -900)); }
    if (S.i === 1) { at("w", 0.3, () => sfx("splash")); if (!ok) at("g", 1.4, () => sfx("tone", 300, 0.4, "sine", 0.2, -200)); }
    if (S.i === 2) { if (ok) at("s", 0.2, () => sfx("noise", 1.4, 0.25, 3000, "highpass")); else if (S.pick === 2) at("b", 1.05, () => sfx("boom")); else at("s", 0.5, () => sfx("sizzle")); }
    if (S.i === 3) { if (ok) { at("t", 0.05, () => sfx("whoosh")); at("sp", 0.8, () => sfx("splash")); } else { at("sp", S.pick === 1 ? 1.1 : 1.5, () => sfx("splash")); at("c", S.pick === 1 ? 1.4 : 1.6, () => sfx("hit")); } }
    if (S.i === 4) { if (ok) at("u", 0.3, () => sfx("levelup")); else at("cr", 0.75, () => sfx("hit")); }
    if (S.i === 5) { if (ok) at("r", 0.35, () => sfx("whoosh")); at("pl", S.pick === 2 ? 1.25 : 1.3, () => { sfx("boom"); sfx("tone", 196, 0.6, "triangle", 0.25); sfx("tone", 233, 0.6, "triangle", 0.2, 0, 0.05); }); }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!S || !g) return;
    if (!AdKit.paused) {
      S.T += dt; if (S.pick < 0) S.T0 += dt; else { S.k += dt; cue(); }
      if (S.pick >= 0 && !S.ended && S.k > 3.1) {
        S.ended = true;
        const sc0 = SCENES[S.i], ok = S.pick === sc0.good, tries = api.tries || 1;
        if (ok) api.done(true, { stars: tries <= 1 ? 3 : tries === 2 ? 2 : 1, coins: tries <= 1 ? 30 : 15 });
        else api.done(false, sc0.fails[S.pick] || { title: "FAIL!", sub: "Try another item.", emoji: "😭" });
        return;
      }
    }
    g.save(); SCENES[S.i].draw(S); g.restore();
    const gr = g.createLinearGradient(0, H - 260, 0, H); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.55)");
    g.fillStyle = gr; g.fillRect(-10, H - 260, W + 20, 270);
  }
  function choose(n) {
    if (!S || S.pick >= 0) return;
    if (S.cardsEl) S.cardsEl.remove();
    S.pick = n; S.k = 0; S.q = {};
  }
  function cards() {
    const sc0 = SCENES[S.i];
    const el = document.createElement("div"); el.className = "pp-pick";
    el.innerHTML = `<div class="ak-mid">RESCUE!</div><div class="ak-sub">${sc0.sub}</div>
      <div class="ak-choices">${sc0.opts.map((o, i) => `<button data-i="${i}"><b>${o.icon}</b>${o.label}</button>`).join("")}</div>`;
    el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { if (AdKit.paused) return; sfx("tap"); choose(+b.dataset.i); }));
    AdKit.view.appendChild(el);
    S.cardsEl = el;
  }
  function start(i, a) {
    stop(); api = a;
    cv = document.createElement("canvas"); cv.className = "pp-rescue";
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    AdKit.view.appendChild(cv); g = cv.getContext("2d");
    S = { i: i % SCENES.length, T: 0, T0: 0, k: 0, pick: -1, gy: 300, ended: false, q: {} };
    resize();
    S.cardTimer = setTimeout(() => { if (S) cards(); }, 700);
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function stop() {
    cancelAnimationFrame(raf); raf = 0;
    if (S) { clearTimeout(S.cardTimer); if (S.cardsEl) S.cardsEl.remove(); }
    if (cv) cv.remove();
    cv = null; g = null; S = null;
  }
  return { start, stop, resize, pick: choose, SCENES };
})();
