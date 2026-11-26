// 16-Bit Gridiron: the match. Downs, clock, scoring, the opponent's simulated drives, kicking, controls, HUD and the main loop.
"use strict";
const FLOW = (() => {
  const { FW, CX, V, cam } = R;
  const $ = s => document.querySelector(s), clamp = DATA.clamp, rnd = DATA.rnd, ri = DATA.ri, pick = DATA.pick, last = SIM.last;
  const ctlEl = $("#ctl"), choiceEl = $("#choice"), oppEl = $("#oppbox");
  const CHAOS = ["EARTHQUAKE", "LOW GRAVITY", "BLIZZARD", "LIGHTNING", "TURBO TURF"];
  const CHAOS_SUB = { EARTHQUAKE: "AFTERSHOCKS ALL DRIVE", "LOW GRAVITY": "HITS SEND THEM FLYING", BLIZZARD: "SLIPPERY TURF", LIGHTNING: "DEFENDERS: DON'T STAND STILL", "TURBO TURF": "EVERYONE IS FASTER" };
  const ctl = ENG.ctl = { keys: { left: 0, right: 0, up: 0, down: 0 }, ptr: null, kind: "" };
  let M = null, raf = 0, lastT = 0, acc = 0, paused = false;
  const fine = matchMedia("(pointer: fine)").matches;

  // ---------------------------------------------------------------- helpers exposed to SIM
  ENG.stat = id => (M.stats[id] = M.stats[id] || { pa: 0, pc: 0, py: 0, ptd: 0, int: 0, ra: 0, ry: 0, rtd: 0, rec: 0, rey: 0, retd: 0, fum: 0 });
  ENG.tick = t => { M.ticker = { text: t, t: 0 }; };
  ENG.banner = (text, col = "#ffd800", sub = "", dur = 1.6) => { M.banner = { text, col, sub, t: 0, dur }; };
  ENG.userQB = () => !!M && (M.userCtl ? !M.userId : false) || !!(ENG.P && ENG.P.qb && ENG.P.qb.user);
  ENG.userDir = (e, isCarrier) => {
    let dx = 0, dy = 0, any = false;
    const p = ctl.ptr;
    if (p && p.mode === "stick") { const ddx = p.cx - p.sx, ddy = p.cy - p.sy; if (Math.hypot(ddx, ddy) > 8) { [dx, dy] = R.dragW(ddx, ddy); any = true; } else if (!isCarrier) return [0, 0]; }
    const k = ctl.keys, kx = k.right - k.left, ky = k.up - k.down;
    if (kx || ky) { any = true; if (V.portrait) { dx += kx; dy += ky; } else { dy += kx; dx -= ky; } }
    if (!any) return isCarrier ? [0, 1] : null;
    const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    if (isCarrier && dy > -0.3) { dy += 0.3; const n = Math.hypot(dx, dy); dx /= n; dy /= n; }
    return [dx, dy];
  };

  // ---------------------------------------------------------------- start / end
  function start(cfg) {
    stop();
    const qlen = cfg.qlen || DATA.settings.qlen;
    M = ENG.M = {
      cfg, home: cfg.home, away: cfg.away, brutal: !!cfg.brutal, demo: cfg.mode === "demo", userId: cfg.userId || null,
      userCtl: cfg.mode !== "demo", coach: cfg.mode === "demo" || (cfg.mode === "career" && cfg.userPos !== "QB"),
      score: [0, 0], q: 1, qlen, clock: qlen, los: 35, down: 1, togo: 10, phase: "intro", phaseT: 0, stats: {}, streak: 0, onFire: false,
      chaos: null, slow: 1, stop: 0, ff: false, ticker: null, banner: null, next: null, halfOver: false, twoPt: false, ot: null,
      firstRecv: cfg.mode === "demo" || Math.random() < 0.5 ? "us" : "them", lastPlay: "SLANTS", fireworks: [], pylons: true
    };
    ENG.P = null; R.resetFX(); R.resize();
    cam.x = CX; cam.y = 40;
    hideOpp(); hideChoice(); setCtl("none");
    ENG.banner(cfg.label || "KICKOFF", "#ffd800", `${cfg.home.name} VS ${cfg.away.name}`, 1.8);
    M.next = M.firstRecv === "us" ? { t: "user", y: 35 } : { t: "opp", y: 25 };
    M.phase = "post"; M.postT = M.demo ? 0.6 : 1.9;
    // a formation to look at while the banner is up
    SIM.setup("SLANTS");
    lastT = performance.now(); acc = 0; paused = false; raf = requestAnimationFrame(frame);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; M = ENG.M = null; ENG.P = null; ctl.ptr = null; hideOpp(); hideChoice(); setCtl("none"); }
  function gameOver() {
    M.phase = "final"; M.over = true;
    const [a, b] = M.score, res = { us: a, them: b, won: a > b, tie: a === b, stats: M.stats, home: M.home, away: M.away };
    if (M.demo) { setTimeout(() => M && M.demo && start(M.cfg), 1500); return; }
    ENG.banner(a > b ? "VICTORY!" : a === b ? "TIE GAME" : "FINAL", a > b ? "#5f5" : a === b ? "#ffd800" : "#f55", `${M.home.id} ${a}  -  ${M.away.id} ${b}`, 99);
    a > b ? SFX.fanfare() : SFX.bad();
    choice("FINAL SCORE", `${M.home.name} ${a} - ${b} ${M.away.name}`, [["CONTINUE", () => { const cb = M.cfg.onEnd; stop(); cb && cb(res); }]]);
  }

  // ---------------------------------------------------------------- clock
  function useTime(sec) {
    M.clock -= sec;
    while (M.clock <= 0 && !M.halfOver) {
      if (M.q === 1 || M.q === 3) { M.q++; M.clock += M.qlen; ENG.tick("END OF QUARTER " + (M.q - 1)); }
      else { M.clock = 0; M.halfOver = true; }
    }
  }
  const halfLeft = () => (M.q === 1 || M.q === 3) ? M.clock + M.qlen : M.clock;
  function proceed() {
    if (!M || M.over) return;
    const n = M.next || { t: "cont" }; M.next = null;
    if (n.poss && M.ot) M.ot[n.poss]++;
    if (M.ot && M.ot.us === M.ot.them && M.ot.us > 0 && M.score[0] !== M.score[1]) return gameOver();
    if (M.halfOver && n.t !== "pat" && n.t !== "kick") {
      M.halfOver = false;
      if (M.q === 2) {
        M.q = 3; M.clock = M.qlen; ENG.banner("HALFTIME", "#ffd800", `${M.home.id} ${M.score[0]} - ${M.away.id} ${M.score[1]}`, 1.8); SFX.whistle();
        M.next = M.firstRecv === "us" ? { t: "opp", y: 25 } : { t: "user", y: 35 }; M.phase = "post"; M.postT = 1.9; return;
      }
      if (M.q === 4 && M.score[0] === M.score[1]) {
        M.q = 5; M.clock = Math.round(M.qlen * 0.75); M.ot = { us: 0, them: 0 }; ENG.banner("OVERTIME", "#ff5a00", "BOTH TEAMS GET THE BALL", 1.8);
        M.next = { t: "user", y: 35 }; M.phase = "post"; M.postT = 1.9; return;
      }
      return gameOver();
    }
    if (n.t === "cont") return presnap();
    if (n.t === "user") return userDrive(n.y);
    if (n.t === "opp") return oppDrive(n.y);
    if (n.t === "pat") return patChoice();
  }

  // ---------------------------------------------------------------- our drives
  function userDrive(y) {
    M.los = y; M.down = 1; M.togo = Math.min(10, 110 - y); M.onFire = M.onFire && M.brutal; M.pylons = true;
    R.resetFX();
    M.chaos = M.brutal && Math.random() < 0.45 ? pick(CHAOS) : null;
    if (M.chaos) { ENG.banner(M.chaos + "!", "#ff5a00", CHAOS_SUB[M.chaos], 1.8); SFX.zap(); }
    presnap();
  }
  function coachCall() {
    if (M.twoPt) return pick(["SLANTS", "OUTS"]);
    const pos = M.cfg.userPos, run = pos === "RB" ? 0.45 : pos === "WR1" ? 0.2 : 0.3;
    if (Math.random() < run) return "RUN";
    return pick(pos === "WR1" ? ["SLANTS", "DEEP", "OUTS", "SLANTS", "DEEP"] : ["SLANTS", "DEEP", "OUTS", "SCREEN"]);
  }
  function presnap() {
    if (M.down === 4 && !M.twoPt) return fourthDown();
    M.phase = "presnap"; M.phaseT = 0;
    M.call = M.coach ? coachCall() : null;
    SIM.setup(M.call || M.lastPlay);
    if (M.demo) return;
    setCtl(M.coach ? "coach" : "plays");
  }
  function snapPlay(key) {
    if (M.phase !== "presnap") return;
    M.lastPlay = key; SIM.setup(key); SIM.snap();
    M.phase = "live"; M.phaseT = 0; ctl.ptr = null; setCtl("live"); SFX.init();
  }
  ENG.endPlay = (type, spot, who, msg) => {
    const P = ENG.P; if (!P || P.over) return;
    P.over = true; M.phase = "post"; M.postT = type === "td" ? 2.4 : 1.6; M.slow = 1; ctl.ptr = null; setCtl("none");
    const los = M.los, yds = type === "td" ? Math.round(110 - los) : Math.round(spot - los), sgn = yds >= 0 ? "+" + yds : String(yds);
    const qb = P.qb, rec = P.caughtBy, car = who && who.side === "O" ? who : null;
    if (["tackle", "oob", "td", "safety"].includes(type) && car) {
      if (rec) { const s = ENG.stat(qb.p.id), r = ENG.stat(rec.p.id); s.py += yds; r.rey += yds; if (type === "td") { s.ptd++; r.retd++; } ENG.tick(`${qb.name} TO ${rec.name} ${sgn}`); }
      else { const s = ENG.stat(car.p.id); s.ra++; s.ry += yds; if (type === "td") s.rtd++; ENG.tick(`${car.name} ${car === qb ? "SCRAMBLE" : "RUN"} ${sgn}`); }
    }
    if (type === "sack") ENG.tick(`${qb.name} SACKED ${sgn}`);
    if (type === "inc") ENG.tick(msg || "INCOMPLETE");
    SFX.whistle();
    useTime(["tackle", "sack"].includes(type) ? 11 : 3);
    if (M.twoPt) {
      M.twoPt = false; const ok = type === "td";
      if (ok) { M.score[0] += 2; celebrate(who); }
      ENG.banner(ok ? "2-POINT GOOD!" : "2-POINT FAILED", ok ? "#5f5" : "#f55");
      M.next = { t: "opp", y: 25, poss: "us" }; return;
    }
    switch (type) {
      case "td": M.score[0] += 6; celebrate(who); M.next = { t: "pat" }; return;
      case "safety": M.score[1] += 2; ENG.banner("SAFETY!", "#f55"); SFX.bad(); M.next = { t: "opp", y: 35, poss: "us" }; return;
      case "int": case "fumble": {
        ENG.banner(type === "int" ? "INTERCEPTED!" : "FUMBLE LOST!", "#f55"); M.streak = 0; M.onFire = false;
        M.next = { t: "opp", y: spot >= 110 ? 20 : clamp(Math.round(110 - spot), 1, 99), poss: "us" }; return;
      }
    }
    if (type !== "inc") M.los = clamp(spot, 10.5, 109.5);
    const gained = type === "inc" ? 0 : spot - los;
    M.togo -= gained;
    if (M.togo <= 0) { M.down = 1; M.togo = Math.min(10, 110 - M.los); ENG.banner("FIRST DOWN", "#ffd800", "", 1.1); SFX.select(); }
    else {
      M.down++;
      if (type === "sack") ENG.banner("SACKED!", "#f55", sgn + " YDS", 1.2);
      else if (type === "inc") ENG.banner(msg || "INCOMPLETE", "#ddd", "", 1.1);
    }
    if (M.down > 4) { ENG.banner("TURNOVER ON DOWNS", "#f55"); M.next = { t: "opp", y: clamp(Math.round(110 - M.los), 1, 99), poss: "us" }; return; }
    M.next = { t: "cont" };
  };
  function celebrate(who) {
    ENG.banner("TOUCHDOWN!", "#ffd800", who ? who.name : "", 2.3); SFX.td(); M.pylons = !M.brutal;
    const P = ENG.P;
    if (M.brutal) {
      [[0, 110], [FW, 110], [0, 120], [FW, 120]].forEach(([x, y], i) => setTimeout(() => { if (!M) return; R.burst(x, y, 40, ["#ff5a00", "#ffd800", "#fff", "#f22"], 9, 10, 1.3, 2); R.ring(x, y, 7, "#ff5a00"); SFX.boom(0.8); R.FX.shake = 14; }, i * 140));
      R.FX.flash = 0.8;
      for (let i = 0; i < 8; i++) M.fireworks.push({ t: 0.3 + i * 0.25, x: rnd(4, FW - 4), y: rnd(110, 120) });
      if (P) P.ents.forEach(e => { if (e.side === "D" && e.state === "ok" && Math.random() < 0.6) SIM.launch(e, who ? who.x : CX, who ? who.y : 112, 8); });
    } else for (let i = 0; i < 4; i++) M.fireworks.push({ t: 0.2 + i * 0.3, x: rnd(8, FW - 8), y: rnd(111, 119) });
  }

  // ---------------------------------------------------------------- PAT, 4th down, kicking
  function patChoice() {
    if (M.coach || M.demo) { kick("xp", 33); return; }
    choice("TOUCHDOWN!", "EXTRA POINT OR GO FOR TWO?", [["KICK XP", () => kick("xp", 33)], ["GO FOR 2", () => { M.twoPt = true; M.los = 107; M.down = 1; M.togo = 3; presnap(); }]]);
  }
  function fourthDown() {
    const dist = Math.round(110 - M.los + 17), canFG = dist <= 60;
    const punt = () => {
      const net = ri(36, 48), land = M.los + net; useTime(8);
      ENG.banner("PUNT", "#ddd", net + " YARDS", 1.3); ENG.tick(`PUNT ${net} YDS`); SFX.kick();
      M.next = { t: "opp", y: land >= 110 ? 20 : clamp(Math.round(110 - land), 1, 99), poss: "us" }; M.phase = "post"; M.postT = 1.4; SIM.setup(M.lastPlay);
    };
    const go = () => { M.phase = "presnap"; M.call = M.coach ? coachCall() : null; SIM.setup(M.call || M.lastPlay); setCtl(M.demo ? "none" : M.coach ? "coach" : "plays"); };
    const fgo = () => kick("fg", dist);
    if (M.coach || M.demo) {
      const c = canFG && dist <= 52 && M.los >= 63 ? "fg" : M.togo <= 1.5 && M.los >= 55 ? "go" : M.los < 75 ? "punt" : canFG ? "fg" : "go";
      ENG.banner("4TH DOWN", "#ffd800", "COACH: " + { fg: "FIELD GOAL", go: "GO FOR IT", punt: "PUNT" }[c], 1.2);
      M.phase = "wait"; setTimeout(() => M && ({ fg: fgo, go, punt })[c](), M.demo ? 500 : 1200); return;
    }
    const opts = [["GO FOR IT", go]];
    if (M.los < 100) opts.push(["PUNT", punt]);
    if (canFG) opts.push([`FIELD GOAL (${dist})`, fgo]);
    M.phase = "wait"; choice(`4TH & ${togoText()}`, "WHAT'S THE CALL, COACH?", opts);
  }
  function kick(type, dist) {
    M.phase = "kick"; setCtl("none");
    const k = M.kick = { type, dist, n: -1, dir: 1, sp: 1.2 + dist / 45, win: clamp(0.42 - (dist - 20) * 0.0075, 0.1, 0.42), st: "aim", t: 0 };
    if (M.coach || M.demo) {
      const p = type === "xp" ? 0.95 : clamp(1.02 - (dist - 20) * 0.012, 0.35, 0.97);
      setTimeout(() => { if (!M || M.kick !== k) return; k.n = Math.random() < p ? rnd(-k.win, k.win) * 0.8 : (Math.random() < 0.5 ? -1 : 1) * rnd(k.win + 0.05, 1); kickTap(true); }, M.demo ? 500 : 1100);
    }
  }
  function kickTap(auto) {
    const k = M.kick; if (!k || k.st !== "aim") return;
    if (!auto && (M.coach || M.demo)) return;
    k.st = "fly"; k.t = 0; k.good = Math.abs(k.n) <= k.win; SFX.kick();
  }
  function kickDone() {
    const k = M.kick; M.kick = null;
    if (k.good) { M.score[0] += k.type === "xp" ? 1 : 3; SFX.good(); ENG.banner(k.type === "xp" ? "EXTRA POINT GOOD" : "IT'S GOOD!", "#5f5", k.type === "fg" ? k.dist + " YARDS" : "", 1.3); }
    else { SFX.bad(); ENG.banner("NO GOOD!", "#f55", "", 1.3); }
    if (k.type === "fg") useTime(5);
    M.next = k.type === "fg" && !k.good ? { t: "opp", y: clamp(Math.round(110 - M.los), 1, 80) < 20 ? 20 : clamp(Math.round(110 - M.los), 20, 99), poss: "us" } : { t: "opp", y: 25, poss: "us" };
    M.phase = "post"; M.postT = 1.4;
  }

  // ---------------------------------------------------------------- their drives (simulated, shown as a play-by-play)
  function simDrive(y, tl) {
    const off = DATA.ovr(M.away, "O"), def = DATA.ovr(M.home, "D"), edge = (off - def) / 100 + (M.away.r - 68) / 200;
    const nm = pos => last((M.away.roster.find(p => p.pos === pos) || { name: "?" }).name);
    const dn = () => last(pick(M.home.roster.filter(p => DATA.DEF.includes(p.pos))).name);
    const ord = ["1ST", "2ND", "3RD", "4TH"];
    let down = 1, togo = 10, time = 0; const lines = [];
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.6;
    for (let n = 0; n < 24; n++) {
      if (time > tl) return { res: "HALF", time: tl, lines };
      const tag = `${ord[down - 1]} & ${togo < 1 ? "IN" : Math.round(togo)}: `;
      if (down === 4) {
        const dist = Math.round(100 - y + 17);
        if (y >= 58 && dist <= 55) { const ok = Math.random() < clamp(1.02 - (dist - 20) * 0.013, 0.35, 0.95); lines.push(`${dist} YD FIELD GOAL... ${ok ? "GOOD" : "NO GOOD!"}`); return { res: ok ? "FG" : "FGMISS", y, time: time + 5, lines }; }
        if (!(togo <= 2 && y >= 45)) { const net = ri(36, 47); lines.push(`PUNT, ${net} YARDS`); return { res: "PUNT", y: y + net, time: time + 8, lines }; }
      }
      time += ri(20, 32);
      const r = Math.random(), to = 0.035 - edge * 0.05 + (M.brutal ? 0.02 : 0);
      if (r < to) {
        const int = Math.random() < 0.6, who = dn();
        lines.push(tag + (int ? `${who} PICKS OFF ${nm("QB")}!` : M.brutal ? `${who} HITS ${nm("RB")} SO HARD THE BALL LEAVES ORBIT. FUMBLE!` : `${who} FORCES A FUMBLE!`));
        return { res: int ? "INT" : "FUM", y: clamp(y + (int ? ri(4, 14) : ri(0, 3)), 1, 99), time, lines };
      }
      let g, txt;
      if (r < to + 0.06) { g = -ri(3, 8); txt = M.brutal ? `${dn()} DROPS ${nm("QB")} LIKE A METEOR ${g}` : `${nm("QB")} SACKED BY ${dn()} ${g}`; }
      else {
        const pass = Math.random() < 0.58;
        g = Math.random() < 0.07 + edge * 0.15 ? ri(15, 45) : Math.round(gauss() * 5.5 + 3.6 + edge * 12);
        if (pass && Math.random() < 0.3) { g = 0; txt = `${nm("QB")} INCOMPLETE`; }
        else txt = pass ? `${nm("QB")} TO ${nm(pick(["WR1", "WR2", "TE", "RB"]))} ${g >= 0 ? "+" + g : g}` : `${nm("RB")} RUN ${g >= 0 ? "+" + g : g}`;
      }
      y += g;
      if (y >= 100) { lines.push(tag + txt.replace(/ [+-]?\d+$/, "") + " TOUCHDOWN!"); return { res: "TD", time, lines }; }
      if (y <= 0) { lines.push(tag + txt + " SAFETY!"); return { res: "SAFETY", time, lines }; }
      togo -= g;
      if (togo <= 0) { down = 1; togo = Math.min(10, 100 - y); txt += " 1ST DOWN"; } else down++;
      lines.push(tag + txt);
      if (down > 4) { lines.push("TURNOVER ON DOWNS!"); return { res: "DOWNS", y, time, lines }; }
    }
    return { res: "PUNT", y: y + 40, time, lines };
  }
  function oppDrive(y) {
    M.phase = "opp"; setCtl("none"); M.chaos = null; R.resetFX();
    const d = simDrive(y, halfLeft());
    let shown = 0, done = false, timer = 0;
    oppEl.innerHTML = `<div class="ohead" style="background:${M.away.c1}">${M.away.city} ${M.away.name} BALL</div><div class="olines"></div><div class="ofoot">TAP TO SKIP</div>`;
    oppEl.hidden = false;
    const lines = oppEl.querySelector(".olines"), foot = oppEl.querySelector(".ofoot");
    const finish = () => {
      if (done) return; done = true; clearInterval(timer);
      lines.innerHTML = d.lines.map(l => `<div>${esc(l)}</div>`).join("");
      let res = "", us = 35;
      switch (d.res) {
        case "TD": { const xp = Math.random() < 0.95; M.score[1] += xp ? 7 : 6; res = "TOUCHDOWN " + M.away.id + (xp ? "" : " (XP MISSED)"); SFX.bad(); break; }
        case "FG": M.score[1] += 3; res = "FIELD GOAL " + M.away.id; break;
        case "FGMISS": res = "FIELD GOAL MISSED!"; us = d.y > 80 ? 30 : 110 - d.y; SFX.good(); break;
        case "PUNT": res = "PUNT"; us = d.y >= 100 ? 30 : 110 - d.y; break;
        case "INT": case "FUM": res = d.res === "INT" ? "INTERCEPTION!" : "FUMBLE RECOVERED!"; us = 110 - d.y; SFX.good(); break;
        case "DOWNS": res = "DEFENSIVE STAND!"; us = 110 - d.y; SFX.good(); break;
        case "SAFETY": M.score[0] += 2; res = "SAFETY!"; us = 45; SFX.good(); break;
        case "HALF": res = M.q >= 4 ? "THE CLOCK RUNS OUT" : "END OF HALF"; break;
      }
      useTime(d.time);
      lines.insertAdjacentHTML("beforeend", `<div class="ores">${esc(res)}</div>`); lines.scrollTop = 1e6;
      foot.textContent = M.demo ? "" : "TAP TO CONTINUE";
      M.next = { t: "user", y: clamp(us, 10.5, 99), poss: "them" };
      if (M.demo) setTimeout(() => { if (M && M.phase === "opp") { hideOpp(); proceed(); } }, 900);
    };
    oppEl.onclick = () => { if (!done) finish(); else { hideOpp(); proceed(); } };
    timer = setInterval(() => {
      if (!M) return clearInterval(timer);
      if (shown >= d.lines.length) return finish();
      lines.insertAdjacentHTML("beforeend", `<div>${esc(d.lines[shown++])}</div>`); lines.scrollTop = 1e6; SFX.blip();
    }, M.demo ? 260 : 420);
  }
  function hideOpp() { oppEl.hidden = true; oppEl.onclick = null; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ---------------------------------------------------------------- DOM: choices and buttons
  function choice(title, sub, opts) {
    choiceEl.innerHTML = `<div class="ctitle">${esc(title)}</div><div class="csub">${esc(sub)}</div><div class="cbtns"></div>`;
    const box = choiceEl.querySelector(".cbtns");
    opts.forEach(([label, fn]) => { const b = document.createElement("button"); b.className = "btn"; b.textContent = label; b.onclick = () => { SFX.select(); hideChoice(); fn(); }; box.appendChild(b); });
    choiceEl.hidden = false; setCtl("none");
  }
  function hideChoice() { choiceEl.hidden = true; }
  function routeArt(key) {
    const c = document.createElement("canvas"); c.width = 48; c.height = 30; const x = c.getContext("2d");
    x.fillStyle = "#1e6a2a"; x.fillRect(0, 0, 48, 30); x.fillStyle = "#fff"; x.fillRect(0, 22, 48, 1);
    const play = DATA.PLAYS[key], sc = 0.85, P = (wx, wy) => [24 + wx * sc, 22 - wy * 0.55];
    const start = { WR1: [-17, -1], WR2: [17, -1], TE: [5.6, -1.2], RB: [2.4, -5] };
    Object.entries(start).forEach(([pos, s]) => {
      const r = play.routes[pos], sgn = s[0] < 0 ? -1 : 1, [sx, sy] = P(s[0], s[1]);
      x.strokeStyle = pos === "RB" ? "#ffd800" : "#fff"; x.lineWidth = 1; x.beginPath(); x.moveTo(sx, sy);
      if (r === "block") { x.lineTo(sx, sy - 3); x.moveTo(sx - 2, sy - 3); x.lineTo(sx + 2, sy - 3); }
      else if (r === "hand") { const [hx, hy] = P(0.4, -5); x.lineTo(hx, hy); x.lineTo(hx - 1, hy - 14); }
      else { let cx = s[0], cy = s[1]; r.forEach(([o, d]) => { const [px, py] = P(s[0] + o * sgn, s[1] + d); x.lineTo(px, py); cx = px; cy = py; }); }
      x.stroke(); x.fillStyle = "#fff"; x.fillRect(sx - 1, sy - 1, 2, 2);
    });
    return c;
  }
  function setCtl(kind) {
    if (ctl.kind === kind) return; ctl.kind = kind; ctlEl.innerHTML = ""; ctlEl.className = "ctl " + kind;
    const btn = (label, fn, cls = "") => { const b = document.createElement("button"); b.className = "btn " + cls; b.innerHTML = label; b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); SFX.init(); fn(); }); ctlEl.appendChild(b); return b; };
    if (kind === "plays") {
      DATA.PLAY_ORDER.forEach((k, i) => { const b = btn(`<span>${DATA.PLAYS[k].label}</span>`, () => snapPlay(k), "play" + (k === M.lastPlay ? " last" : "")); b.prepend(routeArt(k)); if (fine) b.title = "Key " + (i + 1); });
    } else if (kind === "coach") {
      const job = coachJob();
      const card = document.createElement("div"); card.className = "coachcard"; card.innerHTML = `<b>COACH CALLS: ${DATA.PLAYS[M.call].label}</b><span>${job}</span>`; card.prepend(routeArt(M.call)); ctlEl.appendChild(card);
      btn("SNAP ▶", () => snapPlay(M.call), "big");
    } else if (kind === "pocket") btn("🏃 RUN", () => { SIM.scramble(); }, "big");
    else if (kind === "runner") { btn("JUKE", () => SIM.juke(ENG.P.carrier)); btn("STIFF<br>ARM", () => SIM.stiff(ENG.P.carrier)); btn("DIVE", () => SIM.dive(ENG.P.carrier)); }
    else if (kind === "career") {
      btn("🙋 I'M OPEN!", () => { const P = ENG.P, u = P && P.ents.find(e => e.user); if (P && u && !P.thrown) { P.callForIt = true; R.pop(u.x, u.y, "I'M OPEN!", "#fff"); } }, "big");
      btn("⏩", () => { M.ff = !M.ff; }, "ff");
    } else if (kind === "watch") btn("⏩", () => { M.ff = !M.ff; }, "ff");
  }
  function coachJob() {
    const pos = M.cfg.userPos, run = DATA.PLAYS[M.call].kind === "run";
    if (pos === "RB") return run ? "TAKE THE HANDOFF AND RUN" : M.call === "SCREEN" ? "SLIP OUT FOR THE SCREEN" : "RUN YOUR ROUTE. CALL FOR THE BALL";
    if (pos === "WR1") return run ? "FIND SOMEONE TO BLOCK" : "GET OPEN. CALL FOR THE BALL";
    return "";
  }
  function liveCtl() {
    const P = ENG.P; if (!P || M.phase !== "live") return;
    const c = P.carrier, b = P.ball, userCar = c && !c.pocket && (c.user || (M.userCtl && !M.userId));
    let k = "none";
    if (userCar) { k = "runner"; M.ff = false; }
    else if (ENG.userQB() && c && c.pocket && b.h === P.qb && P.play.kind === "pass") k = "pocket";
    else if (M.userId) { const u = P.ents.find(e => e.user); k = u && SIM.elig(u) && P.play.kind === "pass" && !P.thrown ? "career" : "watch"; }
    setCtl(k);
  }

  // ---------------------------------------------------------------- input
  const cv = R.cv;
  cv.addEventListener("pointerdown", e => {
    SFX.init(); if (!M || paused) return;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    if (M.phase === "kick") return kickTap();
    if (M.phase !== "live") return;
    const P = ENG.P, base = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, t: performance.now() };
    if (ENG.userQB() && P.carrier === P.qb && P.qb.pocket && P.ball.h === P.qb && P.play.kind === "pass") ctl.ptr = { ...base, mode: "aim" };
    else ctl.ptr = { ...base, mode: "stick" };
  });
  cv.addEventListener("pointermove", e => { const p = ctl.ptr; if (p && p.id === e.pointerId) { p.cx = e.clientX; p.cy = e.clientY; } });
  const up = e => {
    const p = ctl.ptr; if (!p || p.id !== e.pointerId) return; ctl.ptr = null;
    if (!M || M.phase !== "live") return;
    const P = ENG.P, dx = p.cx - p.sx, dy = p.cy - p.sy, dist = Math.hypot(dx, dy), dt = performance.now() - p.t;
    if (p.mode === "aim") {
      if (dist < 12) { if (DATA.settings.tapThrow) { const [vx, vy] = R.cssToV(p.cx, p.cy), [wx, wy] = R.toW(vx, vy); SIM.throwTo(wx, wy); } return; }
      const t = aimTarget(p); if (t) SIM.throwTo(t[0], t[1]);
      return;
    }
    if (dt < 240 && dist > 30) {
      const c = P.carrier; if (!c || !(c.user || (M.userCtl && !M.userId)) || c.pocket) return;
      const [wx, wy] = R.dragW(dx, dy);
      if (Math.abs(wx) > Math.abs(wy) * 1.1) SIM.juke(c, Math.sign(wx)); else if (wy > 0) SIM.dive(c);
    }
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  function aimTarget(p) {
    const P = ENG.P, qb = P.qb, dx = p.cx - p.sx, dy = p.cy - p.sy, dist = Math.hypot(dx, dy); if (dist < 12) return null;
    const [wx, wy] = R.dragW(dx, dy), wl = Math.hypot(wx, wy) || 1, sign = DATA.settings.aim === "pull" ? -1 : 1;
    const yards = Math.min(SIM.maxDist(qb), dist / Math.min(V.cssW, V.cssH) * 95);
    return [qb.x + sign * wx / wl * yards, qb.y + sign * wy / wl * yards];
  }
  const KEYMAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" };
  addEventListener("keydown", e => {
    if (!M || e.target.tagName === "INPUT") return;
    SFX.init();
    if (KEYMAP[e.code]) { ctl.keys[KEYMAP[e.code]] = 1; e.preventDefault(); }
    if (e.code === "KeyP" || e.code === "Escape") return togglePause();
    if (e.code === "KeyM") return SFX.toggle();
    if (paused) return;
    const P = ENG.P, n = parseInt(e.key, 10);
    if (M.phase === "presnap" && !M.demo) {
      if (M.coach && (e.code === "Space" || e.code === "Enter")) return snapPlay(M.call);
      if (!M.coach && n >= 1 && n <= 5) return snapPlay(DATA.PLAY_ORDER[n - 1]);
      if (!M.coach && (e.code === "Space" || e.code === "Enter")) return snapPlay(M.lastPlay);
    }
    if (M.phase === "kick" && (e.code === "Space" || e.code === "Enter")) return kickTap();
    if (!choiceEl.hidden && e.code === "Enter") { const b = choiceEl.querySelector("button"); b && b.click(); return; }
    if (!oppEl.hidden && (e.code === "Enter" || e.code === "Space")) { oppEl.click(); e.preventDefault(); return; }
    if (M.phase !== "live" || !P) return;
    if (ENG.userQB() && P.qb.pocket && P.ball.h === P.qb && n >= 1 && n <= 4) {
      const r = P.ents.find(q => q.pos === ["WR1", "WR2", "TE", "RB"][n - 1]); if (r) SIM.throwTo(...SIM.leadTarget(P.qb, r)); return;
    }
    if (e.code === "KeyR") return SIM.scramble();
    const c = P.carrier, mine = c && !c.pocket && (c.user || (M.userCtl && !M.userId));
    if (mine && (e.code === "KeyJ" || e.code === "KeyZ")) SIM.juke(c);
    if (mine && (e.code === "KeyK" || e.code === "KeyX")) SIM.stiff(c);
    if (mine && (e.code === "KeyL" || e.code === "KeyC" || e.code === "Space")) { SIM.dive(c); e.preventDefault(); }
    if (e.code === "KeyO" && M.userId) { const u = P.ents.find(q => q.user); if (u && !P.thrown) { P.callForIt = true; R.pop(u.x, u.y, "I'M OPEN!", "#fff"); } }
    if (e.code === "KeyF") M.ff = !M.ff;
  });
  addEventListener("keyup", e => { if (KEYMAP[e.code]) ctl.keys[KEYMAP[e.code]] = 0; });
  addEventListener("blur", () => { Object.keys(ctl.keys).forEach(k => ctl.keys[k] = 0); });
  function togglePause() {
    if (!M || M.demo || M.over) return;
    paused = !paused; const el = $("#pause"); el.hidden = !paused;
  }
  $("#resume").onclick = () => togglePause();
  $("#quit").onclick = () => { const cb = M && M.cfg.onQuit; paused = false; $("#pause").hidden = true; stop(); cb && cb(); };
  $("#pausebtn").onclick = () => togglePause();

  // ---------------------------------------------------------------- loop
  function frame(now) {
    if (!M) return;
    let dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    if (paused) { render(0); raf = requestAnimationFrame(frame); return; }
    if (M.stop > 0) { M.stop -= dt; dt = 0; }
    const speed = (M.slow || 1) * (M.ff ? 3 : 1) * (M.demo ? 1.1 : 1);
    acc += dt * speed; const STEP = 1 / 60; let n = 0;
    while (acc >= STEP && n++ < 12) { update(STEP); acc -= STEP; if (!M) return; }
    render(dt);
    raf = requestAnimationFrame(frame);
  }
  function update(dt) {
    M.phaseT += dt;
    if (M.banner) { M.banner.t += dt; if (M.banner.t > M.banner.dur) M.banner = null; }
    if (M.ticker) M.ticker.t += dt;
    M.fireworks = M.fireworks.filter(f => { f.t -= dt; if (f.t <= 0) { R.burst(f.x, f.y, 26, [pick(["#f33", "#3f3", "#55f", "#ff0", "#f0f", "#0ff"]), "#fff"], 7, 1, 1.1, 1, 9); SFX.pop(); return false; } return true; });
    R.stepFX(dt, M.chaos === "LOW GRAVITY" ? 8 : 24);
    const P = ENG.P;
    if (M.phase === "live") {
      M.clock = Math.max(0, M.clock - dt);
      SIM.step(dt); liveCtl();
    } else if (P && P.over) SIM.step(dt);
    if (M.phase === "post") { M.postT -= dt; if (M.postT <= 0) { M.phase = "between"; proceed(); } }
    if (M.phase === "presnap" && M.demo && M.phaseT > 0.7) snapPlay(M.call || pick(DATA.PLAY_ORDER));
    if (M.phase === "kick" && M.kick) {
      const k = M.kick;
      if (k.st === "aim") { k.n += k.dir * k.sp * dt; if (k.n > 1) { k.n = 1; k.dir = -1; } if (k.n < -1) { k.n = -1; k.dir = 1; } }
      else if (k.st === "fly") { k.t += dt; if (k.t > 1.3) { k.st = "done"; kickDone(); } }
    }
    // camera
    let fx = CX, fy = M.los + 8;
    if (P && (M.phase === "live" || P.over)) { const b = P.ball; fx = b.x; fy = b.y + (P.over ? 0 : 5); }
    const span = (V.portrait ? V.W : V.H) / V.ppy;
    const tx = span >= FW + 4 ? CX : clamp(fx, span / 2 - 3, FW + 3 - span / 2);
    cam.x += (tx - cam.x) * Math.min(1, dt * 5); cam.y += (clamp(fy, 8, 116) - cam.y) * Math.min(1, dt * 4);
  }

  // ---------------------------------------------------------------- render
  function togoText() { return M.togo < 0.6 ? "INCHES" : 110 - M.los <= M.togo + 0.01 ? "GOAL" : String(Math.max(1, Math.round(M.togo))); }
  function spotText() { const y = Math.round(M.los); return y === 60 ? "50" : y < 60 ? "OWN " + (y - 10) : "OPP " + (110 - y); }
  function clockText() { const s = Math.max(0, Math.ceil(M.clock)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  function render(dt) {
    const g = R.g, P = ENG.P;
    if (!M) return;
    R.beginFrame(M.home, M.away);
    R.drawCracks();
    if (P && !M.twoPt && ["presnap", "live"].includes(M.phase)) { R.wline(M.los, "#3fa9ff"); if (110 - M.los > M.togo) R.wline(M.los + M.togo, "#ffd800"); }
    else if (P && M.twoPt) R.wline(M.los, "#3fa9ff");
    // pylons
    [[0, 110], [FW, 110], [0, 120], [FW, 120], [0, 10], [FW, 10], [0, 0], [FW, 0]].forEach(([x, y], i) => {
      if (i < 4 && !M.pylons) return; const [sx, sy] = R.toS(x, y); g.fillStyle = "#ff7a00"; g.fillRect(Math.round(sx - 1), Math.round(sy - 3), 2, 3);
    });
    if (P) {
      // openness rings for a user QB
      if (M.phase === "live" && ENG.userQB() && P.qb.pocket && P.ball.h === P.qb && P.play.kind === "pass") {
        P.ents.forEach(r => {
          if (!SIM.elig(r) || r.state !== "ok" || r.route === "block") return;
          const o = SIM.openness(r), [sx, sy] = R.toS(r.x, r.y);
          g.strokeStyle = o > 3.5 ? "#3f3" : o > 1.8 ? "#ff0" : "#f33"; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(sx), Math.round(sy), 5, 2.5, 0, 0, 6.283); g.stroke();
          if (fine) R.text(String(["WR1", "WR2", "TE", "RB"].indexOf(r.pos) + 1), sx + 6, sy - 2, { c: "#fff", sh: "#000" });
        });
      }
      const list = P.ents.slice().sort((a, b) => R.toS(a.x, a.y)[1] - R.toS(b.x, b.y)[1]);
      list.forEach(R.drawPlayer);
      R.drawBall(P.ball);
    }
    R.drawFXWorld();
    if (P) drawNames(P);
    if (P && ctl.ptr && ctl.ptr.mode === "aim") drawAim(P);
    if (ctl.ptr && ctl.ptr.mode === "stick") drawStick();
    if (M.chaos === "BLIZZARD") R.drawSnow(dt);
    drawHUD();
    if (M.kick) drawKick();
    R.endFrame();
  }
  function drawNames(P) {
    const mode = DATA.settings.names; if (mode === "off" && !M.userId) return;
    P.ents.forEach(e => {
      let show = mode === "all";
      if (mode !== "all") {
        show = e === P.carrier && !(e.pocket && M.phase === "live") || e.user || (M.phase === "presnap" && e.side === "O" && (SIM.elig(e) || e.pos === "QB")) || (P.ball.st === "air" && e === P.target);
        if (mode === "off") show = e.user;
      }
      if (!show || e.state === "air") return;
      const [sx, sy] = R.toS(e.x, e.y, e.z);
      R.text(e.name, sx, sy - 21, { al: "c", c: e.side === "O" ? (e.user ? "#ffd800" : "#fff") : "#ffb0b0", sh: "#000" });
      if (e.user) { const bob = Math.round(Math.sin(performance.now() / 150) * 1.5); R.g.fillStyle = "#ffd800"; R.g.fillRect(Math.round(sx - 2), Math.round(sy - 28 + bob), 5, 1); R.g.fillRect(Math.round(sx - 1), Math.round(sy - 27 + bob), 3, 1); R.g.fillRect(Math.round(sx), Math.round(sy - 26 + bob), 1, 1); }
    });
  }
  function drawAim(P) {
    const t = aimTarget(ctl.ptr); if (!t) return;
    const qb = P.qb, g = R.g, d = Math.hypot(t[0] - qb.x, t[1] - qb.y), peak = 0.5 + d * 0.11;
    g.fillStyle = "#fff";
    for (let i = 1; i < 14; i++) { const u = i / 14, [sx, sy] = R.toS(qb.x + (t[0] - qb.x) * u, qb.y + (t[1] - qb.y) * u, 1.9 + (1 - 1.9) * u + 4 * peak * u * (1 - u)); g.fillRect(Math.round(sx), Math.round(sy), 1, 1); }
    const [tx, ty] = R.toS(t[0], t[1]); g.strokeStyle = "#ffd800"; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(tx), Math.round(ty), 5, 3, 0, 0, 6.283); g.stroke();
    g.fillRect(Math.round(tx) - 7, Math.round(ty), 3, 1); g.fillRect(Math.round(tx) + 5, Math.round(ty), 3, 1);
  }
  function drawStick() {
    const p = ctl.ptr, [ax, ay] = R.cssToV(p.sx, p.sy), [bx, by] = R.cssToV(p.cx, p.cy), g = R.g;
    let dx = bx - ax, dy = by - ay; const d = Math.hypot(dx, dy), m = 16; if (d > m) { dx = dx / d * m; dy = dy / d * m; }
    g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1; g.beginPath(); g.arc(ax, ay, m, 0, 6.283); g.stroke();
    g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.arc(ax + dx, ay + dy, 5, 0, 6.283); g.fill();
  }
  function drawHUD() {
    const g = R.g, W = V.W;
    g.fillStyle = "rgba(8,10,40,.82)"; g.fillRect(0, 0, W, 21);
    g.fillStyle = M.home.c1; g.fillRect(3, 2, 22, 9); g.fillStyle = M.away.c1; g.fillRect(52, 2, 22, 9);
    R.text(M.home.id, 4, 3, { c: "#fff", sh: "#000" }); R.text(M.score[0], 28, 3, { c: "#fff" });
    R.text(M.away.id, 53, 3, { c: "#fff", sh: "#000" }); R.text(M.score[1], 77, 3, { c: "#fff" });
    R.text((M.q > 4 ? "OT" : "Q" + M.q) + " " + clockText(), W - 4, 3, { al: "r", c: M.clock < 30 ? "#f66" : "#ffd800" });
    let sit = M.twoPt ? "2-PT TRY" : `${["1ST", "2ND", "3RD", "4TH"][Math.min(3, M.down - 1)]} & ${togoText()}  ${spotText()}`;
    if (["opp", "kick"].includes(M.phase)) sit = M.phase === "opp" ? M.away.id + " BALL" : M.kick && M.kick.type === "xp" ? "EXTRA POINT" : "FIELD GOAL";
    R.text(sit, 4, 13, { c: "#cfe" });
    let rx = W - 4;
    if (M.brutal) { rx -= R.text("BRUTAL", rx, 13, { al: "r", c: "#f44" }) + 6; }
    if (M.onFire) rx -= R.text("ON FIRE", rx, 13, { al: "r", c: Math.floor(performance.now() / 120) % 2 ? "#ff5a00" : "#ffd800" }) + 6;
    if (M.chaos && rx > 120) R.text(M.chaos, rx, 13, { al: "r", c: "#8af" });
    if (M.ticker && M.ticker.t < 4) { const w = FONT.width(M.ticker.text); g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(Math.round(W / 2 - w / 2 - 3), 23, w + 6, 11); R.text(M.ticker.text, W / 2, 25, { al: "c", c: "#fff" }); }
    if (M.banner) {
      const b = M.banner, k = Math.min(1, b.t * 6), s = Math.max(2, Math.min(4, Math.floor(W * 0.9 / Math.max(1, FONT.width(b.text))))), y = Math.round(V.H * 0.38);
      if (k > 0.2 && !(b.t > b.dur - 0.3 && Math.floor(b.t * 20) % 2)) {
        g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, y - 6 * s / 2 - 4, W, 7 * s + (b.sub ? 16 : 8));
        R.text(b.text, W / 2, y - 3 * s, { al: "c", s, c: b.col, ol: "#000" });
        if (b.sub) R.text(b.sub, W / 2, y + 4 * s + 2, { al: "c", c: "#fff", sh: "#000" });
      }
    }
    if (M.ff) R.text(">> FAST", 4, 25, { c: "#ffd800", sh: "#000" });
  }
  function drawKick() {
    const k = M.kick, g = R.g, W = V.W, H = V.H, cx = W / 2, py = Math.round(H * 0.28), pw = 34;
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffd800"; g.fillRect(cx - pw, py, pw * 2, 2); g.fillRect(cx - pw, py - 40, 2, 42); g.fillRect(cx + pw - 2, py - 40, 2, 42); g.fillRect(cx - 1, py, 2, 22);
    R.text(k.type === "xp" ? "EXTRA POINT" : `FIELD GOAL: ${k.dist} YDS`, cx, py + 30, { al: "c", c: "#fff", sh: "#000" });
    const mw = Math.min(W * 0.8, 220), mx = cx - mw / 2, my = Math.round(H * 0.8);
    g.fillStyle = "#300"; g.fillRect(mx, my, mw, 10); g.fillStyle = "#2a2"; g.fillRect(Math.round(cx - k.win * mw / 2), my, Math.round(k.win * mw), 10);
    g.fillStyle = "#fff"; g.fillRect(Math.round(cx + k.n * mw / 2) - 1, my - 3, 3, 16);
    if (k.st === "aim") { if (!(M.coach || M.demo) && Math.floor(performance.now() / 300) % 2) R.text(fine ? "CLICK OR SPACE TO KICK" : "TAP TO KICK", cx, my + 16, { al: "c", c: "#ffd800", sh: "#000" }); }
    const u = k.st === "aim" ? 0 : Math.min(1, k.t / 1.1);
    const bx = cx + k.n * pw * 1.6 * u, by = my - 12 + (py - 18 - (my - 12)) * u - Math.sin(u * Math.PI) * 30, s = Math.max(1, Math.round(3 - u * 2));
    g.fillStyle = "#7a3a12"; g.fillRect(Math.round(bx - s), Math.round(by - s), s * 2 + 1, s * 2);
  }

  addEventListener("resize", () => { if (M) R.resize(); });
  return { start, stop, get M() { return M; }, togglePause };
})();
