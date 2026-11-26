// 16-Bit Gridiron: one live play. Formation, routes, blocking, coverage, passing, tackling, fumbles and Brutal-mode chaos.
"use strict";
const ENG = { M: null, P: null };
const SIM = (() => {
  const { FW, CX } = R;
  const clamp = DATA.clamp, rnd = DATA.rnd;
  const hyp = Math.hypot, last = n => String(n).split(/[. ]+/).filter(Boolean).pop() || n;
  const BRUTAL_WORDS = ["OBLITERATED!", "WIPED!", "EARTHQUAKE!", "RICHTER 9.0", "CTRL+ALT+DELETED", "BLUE SCREENED!", "FATAL EXCEPTION 0E",
    "404: DEFENDER NOT FOUND", "DEFRAGMENTED!", "SENT TO THE RECYCLE BIN", "IT'S NOW SAFE TO TURN OFF", "SEGFAULT!", "DISK ERROR!", "ABORT, RETRY, FAIL?"];
  const grav = () => (ENG.M.chaos === "LOW GRAVITY" ? 8 : 24);

  // ---------------------------------------------------------------- formation
  const FORM = { QB: [0, -4.5], RB: [2.4, -5], WR1: [-17, -1], WR2: [17, -1], TE: [5.6, -1.2], OL1: [-1.6, -1], OL2: [1.6, -1],
    DL1: [-1.7, 1.2], DL2: [1.7, 1.2], LB1: [-4.5, 5], LB2: [4.5, 5], CB1: [-17, 5.5], CB2: [17, 5.5], S: [0, 13] };
  function pal(team, away) {
    let J = team.c1, T = team.c2;
    if (away && R.cdist(team.c1, ENG.M.home.c1) < 140) { J = team.c2; T = team.c1; }
    return { J, T, H: team.c1 === "#262626" ? "#3a3a3a" : team.c1, P: R.shade(T, 0.3), K: "#e0a878" };
  }
  function entity(p, side, team, away, los) {
    const f = FORM[p.pos], top = side === "O" ? 6.0 + (p.spd - 50) * 0.05 : 5.75 + (p.spd - 50) * 0.045 + (ENG.M.away.r - 65) * 0.01;
    const e = { p, side, pos: p.pos, name: last(p.name), x: CX + f[0], y: clamp(los + f[1], 0.5, 119.5), vx: 0, vy: 0, z: 0, vz: 0, ang: 0,
      spd: p.pos.startsWith("OL") || p.pos.startsWith("DL") ? top - 0.7 : p.pos === "QB" ? top - 0.3 : top,
      acc: side === "O" ? 26 : 17 + (p.tkl - 50) * 0.08, state: "ok", downT: 0, stun: 0, eng: null, beat: 0, inv: 0, boost: 0, stiff: 0,
      jukeCD: 0, stiffCD: 0, tryT: 0, anim: Math.random() * 3, pal: pal(team, away), route: null, wi: 0, user: false };
    if (side === "D" && e.y < los + 0.8) e.y = los + 0.8;
    return e;
  }
  function setup(playKey) {
    const M = ENG.M, los = M.los, P = ENG.P = {
      key: playKey, play: DATA.PLAYS[playKey], t: 0, ents: [], ball: null, carrier: null, over: false, thrown: false, live: false,
      blitz: null, aiThrowT: rnd(1.5, 2.8), callForIt: false, result: null, deadT: 0, gainedFromCatch: null, startLos: los, chaosT: rnd(1.8, 3.5)
    };
    M.home.roster.forEach(p => { if (DATA.OFF.includes(p.pos)) P.ents.push(entity(p, "O", M.home, false, los)); });
    M.away.roster.forEach(p => { if (DATA.DEF.includes(p.pos)) P.ents.push(entity(p, "D", M.away, true, los)); });
    const by = pos => P.ents.find(e => e.pos === pos);
    P.qb = by("QB"); P.rb = by("RB");
    P.ents.forEach(e => { if (M.userId && e.p.id === M.userId) e.user = true; });
    P.ball = { st: "held", h: P.qb, x: P.qb.x, y: P.qb.y, z: 1.2, vx: 0, vy: 0, vz: 0, t: 0, T: 0 };
    P.carrier = P.qb; P.qb.pocket = true;
    return P;
  }
  function snap() {
    const P = ENG.P, M = ENG.M, play = P.play;
    P.live = true; P.t = 0;
    P.ents.forEach(e => {
      if (e.side !== "O") return;
      const r = play.routes[e.pos], sgn = e.x < CX - 0.5 ? -1 : 1;
      if (e.pos.startsWith("OL")) e.blocker = true;
      if (r === "block") { e.blocker = true; e.route = "block"; }
      else if (r === "hand") e.route = "hand";
      else if (Array.isArray(r)) e.route = r.map(([o, d]) => [clamp(e.x + o * sgn, 1, FW - 1), clamp(e.y + d, 0, 119)]);
    });
    if (play.kind === "pass" && !play.screen && Math.random() < 0.25) P.blitz = Math.random() < 0.5 ? "LB1" : "LB2";
    SFX.hike();
  }
  const ents = () => ENG.P.ents;
  const alive = e => e.state === "ok";
  const elig = e => ["WR1", "WR2", "TE", "RB"].includes(e.pos);
  function nearest(list, x, y, f = () => true) { let b = null, bd = 1e9; for (const e of list) if (alive(e) && f(e)) { const d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return [b, bd]; }
  const defs = () => ents().filter(e => e.side === "D"), offs = () => ents().filter(e => e.side === "O");
  function openness(r) { const [, d] = nearest(defs(), r.x, r.y, e => !e.eng); return d; }

  // ---------------------------------------------------------------- passing
  function ballSpeed(qb) { return (17 + (qb.p.arm - 50) * 0.15) * (ENG.M.onFire ? 1.12 : 1); }
  function maxDist(qb) { return 32 + (qb.p.arm - 50) * 0.5; }
  function leadTarget(qb, r) {
    let tx = r.x, ty = r.y; const v = ballSpeed(qb);
    for (let k = 0; k < 3; k++) { const T = hyp(tx - qb.x, ty - qb.y) / v; tx = r.x + r.vx * T; ty = r.y + r.vy * T; }
    return [clamp(tx, 0.8, FW - 0.8), Math.min(ty, 119)];
  }
  function throwTo(tx, ty) {
    const P = ENG.P, qb = P.qb, b = P.ball, M = ENG.M;
    if (b.st !== "held" || b.h !== qb || !P.qb.pocket) return;
    let dx = tx - qb.x, dy = ty - qb.y, d = hyp(dx, dy); const md = maxDist(qb);
    if (d < 1.5) return;
    if (d > md) { tx = qb.x + dx / d * md; ty = qb.y + dy / d * md; d = md; }
    const err = (1 - qb.p.acc / 115) * d * 0.07; tx += rnd(-err, err); ty += rnd(-err, err);
    Object.assign(b, { st: "air", h: null, sx: qb.x, sy: qb.y, sz: 1.9, tx, ty, t: 0, T: d / ballSpeed(qb), peak: (0.5 + d * 0.11) * (M.chaos === "LOW GRAVITY" ? 1.6 : 1) });
    P.thrown = true; P.carrier = null; qb.pocket = false; P.throwFrom = qb.y; P.throwT = P.t;
    // the receiver who can best get there goes for it
    let best = null, bd = 1e9;
    offs().forEach(r => { if (!elig(r) || !alive(r)) return; const fx = r.x + r.vx * b.T * 0.5, fy = r.y + r.vy * b.T * 0.5, dd = hyp(fx - tx, fy - ty) - r.spd * b.T; if (dd < bd) { bd = dd; best = r; } });
    P.target = best; if (best && bd < 3.5) best.chase = [tx, ty];
    ENG.stat(qb.p.id).pa++;
    SFX.throwS();
  }
  function aiQB(dt) {
    const P = ENG.P, qb = P.qb;
    if (P.play.kind !== "pass" || P.ball.st !== "held" || P.ball.h !== qb || !qb.pocket) return;
    const [, pd] = nearest(defs(), qb.x, qb.y, e => !e.eng);
    const pressure = pd < 2.2, ready = P.t > P.aiThrowT || pressure || (P.play.screen && P.t > 0.9);
    const cands = offs().filter(r => elig(r) && alive(r) && r.route !== "block");
    let best = null, bs = -1e9;
    cands.forEach(r => {
      const o = openness(r), depth = r.y - ENG.M.los;
      let s = Math.min(o, 6) + Math.min(depth, 25) * 0.07; if (r.user && P.callForIt) s += 3; if (r.user) s += 0.4;
      if (s > bs) { bs = s; best = r; best._o = o; }
    });
    if (!best) return;
    if (P.callForIt && best.user && P.t > 0.6) return throwTo(...leadTarget(qb, best));
    if (ready && (best._o > 1.6 || pressure || P.t > 4.2)) {
      if (best._o < 1 && P.t > 4.2) return throwTo(qb.x < CX ? -3 : FW + 3, qb.y + 12); // throw it away
      throwTo(...leadTarget(qb, best));
    } else if (best._o > 4.5 && P.t > 1.0 && best.y > ENG.M.los + 4) throwTo(...leadTarget(qb, best));
  }
  function resolveCatch() {
    const P = ENG.P, b = P.ball, M = ENG.M;
    b.st = "dead";
    if (b.tx < 0 || b.tx > FW || b.ty > 120) return incomplete(b.tx < 0 || b.tx > FW ? "OUT OF BOUNDS" : "OVERTHROWN");
    const [o, dO] = nearest(offs(), b.x, b.y, e => elig(e)), [d, dD] = nearest(defs(), b.x, b.y);
    const oIn = o && dO < 1.7, dIn = d && dD < 1.4;
    if (dIn && (!oIn || dD < dO - 0.35)) {
      if (Math.random() < 0.38 - (d.p.hnd < 60 ? 0.1 : 0)) return intercept(d);
      ENG.tick("BROKEN UP BY " + d.name); return incomplete("PASS BROKEN UP");
    }
    if (oIn) {
      let p = 0.55 + o.p.hnd / 220 - Math.max(0, dO - 0.9) * 0.25 - (d && dD < 1.6 ? 0.32 - dD * 0.1 : 0);
      if (o.user) p += 0.05;
      if (Math.random() < clamp(p, 0.08, 0.97)) return caught(o);
      if (dIn && Math.random() < 0.18) return intercept(d);
      ENG.tick("DROPPED BY " + o.name); SFX.drop(); return incomplete("DROPPED!");
    }
    return incomplete("INCOMPLETE");
  }
  function caught(o) {
    const P = ENG.P, b = P.ball, M = ENG.M;
    b.st = "held"; b.h = o; P.carrier = o; o.chase = null; o.pocket = false; P.caughtBy = o;
    const s = ENG.stat(P.qb.p.id); s.pc++; ENG.stat(o.p.id).rec++;
    SFX.catchS(); SFX.swell(0.18, 1.2);
    M.streak = (M.streak || 0) + 1;
    if (M.brutal) {
      o.boost = 2.6; SFX.boost(); R.pop(o.x, o.y, "TURBO!", "#ff8a00");
      if (M.streak === 3 && !M.onFire) { M.onFire = true; ENG.banner("ON FIRE!", "#ff5a00", "3 CATCHES IN A ROW"); SFX.fanfare(); }
    }
    if (o.y >= 110) return ENG.endPlay("td", o.y, o);
  }
  function intercept(d) {
    const P = ENG.P; P.ball.st = "dead"; SFX.bad(); ENG.stat(P.qb.p.id).int++;
    ENG.tick("INTERCEPTED BY " + d.name); ENG.endPlay("int", d.y, d);
  }
  function incomplete(msg) {
    const P = ENG.P; P.ball.st = "dead"; P.ball.vx = rnd(-3, 3); P.ball.vy = rnd(-2, 2); P.ball.vz = 3; P.bounce = true;
    if (ENG.M.brutal) ENG.M.streak = 0, ENG.M.onFire && (ENG.M.onFire = false, R.pop(P.ball.x, P.ball.y, "FIRE'S OUT", "#aaa"));
    ENG.endPlay("inc", ENG.M.los, null, msg);
  }

  // ---------------------------------------------------------------- moves
  function juke(e, dir) {
    if (e.jukeCD > 0 || e.state !== "ok") return;
    if (!dir) { const [d] = nearest(defs(), e.x, e.y); dir = d ? (d.x > e.x ? -1 : 1) : 1; if (e.x < 3) dir = 1; if (e.x > FW - 3) dir = -1; }
    e.inv = 0.38; e.jukeCD = 1.0; e.jx = dir * e.spd * 1.7; SFX.juke();
    if (ENG.M.brutal) e.ghostT = 0.4;
  }
  function stiff(e) { if (e.stiffCD > 0 || e.state !== "ok") return; e.stiff = 0.55; e.stiffCD = 1.6; SFX.stiff(); }
  function dive(e) { if (e.state !== "ok" || e.dive) return; e.dive = 0.32; SFX.juke(); }
  function scramble() { const P = ENG.P; if (P.carrier === P.qb && P.qb.pocket && P.ball.h === P.qb) { P.qb.pocket = false; ENG.tick(P.qb.name + " SCRAMBLES"); } }

  // ---------------------------------------------------------------- brutal impact
  function launch(e, fx, fy, power, orbit) {
    const dx = e.x - fx, dy = e.y - fy, d = hyp(dx, dy) || 1;
    e.state = "air"; e.eng && (e.eng.eng = null); e.eng = null; e.z = 0.2;
    e.vz = orbit ? 28 : 4 + power * 0.55 * (0.6 + Math.random() * 0.6);
    const hv = orbit ? 5 : 3 + power * 0.7; e.vx = dx / d * hv; e.vy = dy / d * hv; e.spin = rnd(-16, 16); e.orbit = orbit;
  }
  function quake(x, y, power, skip = []) {
    const M = ENG.M;
    if (!M.brutal) { R.FX.shake = Math.max(R.FX.shake, 1.5 + power * 0.15); R.burst(x, y, 6, ["#6a4a2a", "#2f8f3a"], 3, 3, 0.5); SFX.hit(power / 8); return; }
    R.FX.shake = Math.min(18, Math.max(R.FX.shake, 4 + power * 1.2)); M.stop = 0.05 + power * 0.008; R.FX.flash = Math.max(R.FX.flash, 0.15 + power * 0.02);
    R.ring(x, y, 3 + power * 0.3, "#fff"); R.ring(x, y, 2 + power * 0.2, "#ffd800", 0.35);
    R.burst(x, y, 18 + power * 3, ["#6a4a2a", "#4a3018", "#2f8f3a", "#3aa848", "#fff"], 4 + power * 0.6, 5 + power * 0.5, 1.1);
    R.crack(x, y, power);
    ents().forEach(e => { if (skip.includes(e) || e.state !== "ok") return; const d = hyp(e.x - x, e.y - y); if (d < 2.2 + power * 0.22 && e !== ENG.P.carrier) launch(e, x, y, power * (1 - d / 6)); });
    R.pop(x, y, DATA.pick(BRUTAL_WORDS), DATA.pick(["#ffd800", "#ff5a00", "#ff2a6a", "#5af"]));
    SFX.boom(power / 8); SFX.crunch(); SFX.swell(0.45, 2);
  }

  // ---------------------------------------------------------------- AI desires
  function toward(e, tx, ty, k = 1) { const dx = tx - e.x, dy = ty - e.y, d = hyp(dx, dy); if (d < 0.15) return [0, 0]; const s = Math.min(1, d / 1.2) * k; return [dx / d * s, dy / d * s]; }
  function pursue(e, c) {
    const d = hyp(c.x - e.x, c.y - e.y), lead = clamp(d / e.spd, 0, 1.1) * 0.75;
    return toward(e, c.x + c.vx * lead, c.y + c.vy * lead);
  }
  function cover(e, r, cushion) {
    const M = ENG.M, tx = r.x + r.vx * 0.35, ty = Math.max(r.y + r.vy * 0.35 + cushion, M.los + 0.5);
    return toward(e, tx, ty);
  }
  function desire(e) {
    const P = ENG.P, M = ENG.M, b = P.ball, c = P.carrier, los = M.los;
    if (e.side === "O") {
      if (e === c) return c.pocket ? qbPocket(e) : runnerAI(e);
      if (e.chase && b.st === "air") return toward(e, e.chase[0], e.chase[1]);
      if (b.st === "loose") return toward(e, b.x, b.y);
      if (e.pos === "QB") return P.thrown ? [0, 0.2] : toward(e, CX - 0.6, los - 5.5, 0.5);
      if (c && !c.pocket) {
        e.blocker = true;
        const [d] = nearest(defs(), c.x, c.y, q => !q.eng && hyp(q.x - c.x, q.y - c.y) < 9 && q.y > c.y - 2);
        if (d) return toward(e, d.x + (c.x - d.x) * 0.15, d.y + (c.y - d.y) * 0.15);
        return toward(e, c.x + (e.x < c.x ? -3 : 3), c.y + 4);
      }
      if (e.pos.startsWith("OL")) {
        if (P.play.screen && P.t > 0.9) { const [d] = nearest(defs(), e.x, e.y + 4, q => q.pos.startsWith("LB")); if (d) return toward(e, d.x, d.y); }
        const mine = P.ents.find(q => q.pos === (e.pos === "OL1" ? "DL1" : "DL2"));
        const t = mine && alive(mine) && !(mine.eng && mine.eng !== e) ? mine : nearest(defs(), e.x, e.y, q => !q.eng && q.y < los + 6)[0];
        if (t) return toward(e, t.x + (P.qb.x - t.x) * 0.25, t.y + (P.qb.y - t.y) * 0.25);
        return toward(e, e.x, los - 1.5);
      }
      if (e.route === "block") { const [d] = nearest(defs(), e.x, e.y, q => !q.eng); return d ? toward(e, d.x, d.y) : [0, 0.5]; }
      if (e.route === "hand") return toward(e, CX + 0.4, los - 5.2);
      if (Array.isArray(e.route)) {
        while (e.wi < e.route.length && hyp(e.route[e.wi][0] - e.x, e.route[e.wi][1] - e.y) < 0.8) e.wi++;
        if (e.wi < e.route.length) return toward(e, ...e.route[e.wi]);
        const a = e.route[e.route.length - 2] || [e.x, e.y - 1], z = e.route[e.route.length - 1];
        let dx = z[0] - a[0], dy = z[1] - a[1], d = hyp(dx, dy) || 1; dx /= d; dy /= d;
        if ((e.x < 2 && dx < 0) || (e.x > FW - 2 && dx > 0)) { dx = 0; dy = 1; }
        if (e.y > 117) dy = 0;
        return [dx, dy];
      }
      return [0, 0];
    }
    // defense
    if (b.st === "loose") return toward(e, b.x, b.y);
    if (b.st === "air") {
      const dl = hyp(b.tx - e.x, b.ty - e.y), left = b.T - b.t;
      if (dl - e.spd * (left + 0.25) < 2.5 && P.t - P.throwT > 0.15) return toward(e, b.tx, b.ty);
      if (P.target) return pursue(e, P.target);
    }
    if (c && !c.pocket) return pursue(e, c);
    if (c && c.pocket) {
      if (e.pos.startsWith("DL") || e.pos === P.blitz) return pursue(e, c);
      if (P.play.kind === "run" && P.t > 0.25) return toward(e, c.x, c.y + 3, 0.6);
      const man = { CB1: "WR1", CB2: "WR2", LB1: "RB", LB2: "TE" }[e.pos];
      if (man) { const r = P.ents.find(q => q.pos === man); if (r && alive(r)) return cover(e, r, e.pos.startsWith("CB") ? 1.4 : 2.2); }
      if (e.pos === "S") {
        let deep = null; offs().forEach(r => { if (elig(r) && (!deep || r.y > deep.y)) deep = r; });
        return toward(e, CX + ((deep ? deep.x : CX) - CX) * 0.6, Math.max(los + 11, (deep ? deep.y : los) + 4));
      }
    }
    return [0, 0];
  }
  function qbPocket(e) {
    const P = ENG.P, M = ENG.M;
    if (P.play.kind === "run") return toward(e, CX - 0.4, M.los - 5);
    const k = ENG.ctl.keys, w = ENG.userQB() ? (k.left ? -1 : 0) + (k.right ? 1 : 0) : 0;
    return toward(e, clamp(CX + w * 3, 1, FW - 1), M.los - 6.5, 0.55);
  }
  function runnerAI(e) {
    let lx = 0; const ahead = defs().filter(d => alive(d) && !d.eng && d.y > e.y - 1.5 && hyp(d.x - e.x, d.y - e.y) < 7);
    ahead.forEach(d => { const dx = e.x - d.x, dd = Math.max(0.6, hyp(dx, d.y - e.y)); lx += Math.sign(dx || 1) / (dd * dd) * 6; });
    if (e.x < 4) lx += (4 - e.x) * 0.4; if (e.x > FW - 4) lx -= (e.x - FW + 4) * 0.4;
    const close = ahead.find(d => hyp(d.x - e.x, d.y - e.y) < 1.8);
    if (close && Math.random() < 0.08) (Math.random() < 0.5 ? juke(e) : stiff(e));
    const d = hyp(lx, 1); return [lx / d, 1 / d];
  }

  // ---------------------------------------------------------------- step
  function step(dt) {
    const P = ENG.P, M = ENG.M, b = P.ball, G = grav();
    if (!P || !P.live) return;
    if (P.over) return coast(dt, G);
    P.t += dt;
    const all = P.ents, c = P.carrier;
    // handoff
    if (P.play.kind === "run" && c === P.qb && b.h === P.qb && (hyp(P.rb.x - P.qb.x, P.rb.y - P.qb.y) < 1.4 || P.t > 0.75)) {
      b.h = P.rb; P.carrier = P.rb; P.qb.pocket = false; P.rb.pocket = false; P.handed = true;
    }
    if (!ENG.userQB()) aiQB(dt);
    // movement
    const accK = M.chaos === "BLIZZARD" ? 0.45 : 1, spdK = M.chaos === "TURBO TURF" ? 1.25 : 1;
    for (const e of all) {
      e.inv = Math.max(0, e.inv - dt); e.jukeCD = Math.max(0, e.jukeCD - dt); e.stiff = Math.max(0, e.stiff - dt); e.stiffCD = Math.max(0, e.stiffCD - dt);
      e.boost = Math.max(0, e.boost - dt); e.beat = Math.max(0, e.beat - dt); e.tryT = Math.max(0, e.tryT - dt); e.stun = Math.max(0, e.stun - dt); e.slow = Math.max(0, (e.slow || 0) - dt);
      if (e.state === "air") {
        e.vz -= G * dt; e.z += e.vz * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.ang += e.spin * dt;
        if (e.z <= 0 && e.vz < 0) {
          e.z = 0; e.state = "down"; e.downT = rnd(1.0, 1.8); e.lie = e.ang; e.vx = e.vy = 0;
          if (e.orbit) { e.orbit = false; quake(e.x, e.y, 9, [e]); R.pop(e.x, e.y, "METEOR!", "#ff5a00"); }
          else if (M.brutal) { R.burst(e.x, e.y, 6, ["#6a4a2a", "#3aa848"], 2, 2, 0.4); R.FX.shake = Math.max(R.FX.shake, 2); }
        }
        continue;
      }
      if (e.state === "down") { e.downT -= dt; if (e.downT <= 0 && e !== c) e.state = "ok"; continue; }
      let want = null;
      if (e.stun > 0) want = [0, 0];
      else if (!e.pocket && (e.user || (e === c && M.userCtl && !M.userId))) want = ENG.userDir(e, e === c);
      if (!want) want = desire(e);
      let sp = e.spd * spdK * (e.boost > 0 ? 1.5 : 1) * (e.side === "O" && M.onFire ? 1.08 : 1) * (e.slow > 0 ? 0.7 : 1);
      if (e.eng) sp *= 0.12;
      let tvx = want[0] * sp, tvy = want[1] * sp;
      if (e.dive) { e.dive -= dt; tvx = 0; tvy = 9; if (e.dive <= 0) { e.dive = 0; if (e === P.carrier) { ENG.endPlay(e.y >= 110 ? "td" : "tackle", e.y, e, "DIVE"); } } }
      if (e.jx) { tvx = e.jx; e.jx *= Math.pow(0.002, dt); if (Math.abs(e.jx) < 1) e.jx = 0; }
      const dvx = tvx - e.vx, dvy = tvy - e.vy, dl = hyp(dvx, dvy), mx = e.acc * accK * dt * (e.jx ? 3 : 1);
      if (dl > mx) { e.vx += dvx / dl * mx; e.vy += dvy / dl * mx; } else { e.vx = tvx; e.vy = tvy; }
      e.x += e.vx * dt; e.y += e.vy * dt; e.anim += hyp(e.vx, e.vy) * dt;
      if (e !== P.carrier) e.x = clamp(e.x, -2, FW + 2);
      e.y = clamp(e.y, -1, 121);
      if (e.ghostT > 0 || (M.chaos === "TURBO TURF" && e === P.carrier)) { e.ghostT = (e.ghostT || 0) - dt; if (Math.random() < 0.5) R.FX.ghosts.push({ x: e.x, y: e.y, spr: R.sprite(R.view(e), 0, e.pal), a: 1 }); }
      if (e.boost > 0 || (M.onFire && e === P.carrier)) R.FX.parts.push({ x: e.x + rnd(-0.3, 0.3), y: e.y - 0.4, z: rnd(0.2, 1.4), vx: -e.vx * 0.2, vy: -e.vy * 0.2, vz: 1, life: 0.35, col: DATA.pick(["#ff5a00", "#ffd800", "#ff2a00"]), size: 1 });
    }
    // spacing
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], q = all[j]; if (!alive(a) || !alive(q) || a.eng === q) continue;
      if (a === P.carrier || q === P.carrier) continue;
      const dx = q.x - a.x, dy = q.y - a.y, d = hyp(dx, dy);
      if (d < 0.7 && d > 0.001) { const k = (0.7 - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; q.x += dx * k; q.y += dy * k; }
    }
    blocks(dt);
    ballStep(dt);
    if (P.over) return;
    tackles();
    if (P.over) return;
    bounds();
    chaos(dt);
  }
  function coast(dt, G) {
    const P = ENG.P, b = P.ball;
    for (const e of P.ents) {
      if (e.state === "air") {
        e.vz -= G * dt; e.z += e.vz * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.ang += e.spin * dt;
        if (e.z <= 0 && e.vz < 0) { e.z = 0; e.state = "down"; e.downT = 9; e.lie = e.ang; e.vx = e.vy = 0; if (e.orbit) { e.orbit = false; R.ring(e.x, e.y, 4, "#ff5a00"); R.burst(e.x, e.y, 20, ["#6a4a2a", "#ff5a00"], 5, 5); R.crack(e.x, e.y, 8); R.FX.shake = 10; SFX.boom(1); } }
        continue;
      }
      if (e.state !== "ok") continue;
      e.vx *= Math.pow(0.05, dt); e.vy *= Math.pow(0.05, dt); e.x += e.vx * dt; e.y += e.vy * dt; e.anim += Math.hypot(e.vx, e.vy) * dt;
    }
    if (b.st === "held" && b.h) { b.x = b.h.x + 0.3; b.y = b.h.y; b.z = (b.h.z || 0) + 1.1; }
    else { b.vz -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) * 0.4; b.vx *= 0.7; b.vy *= 0.7; if (b.vz < 0.5) b.vz = 0; } }
  }
  function blocks(dt) {
    const P = ENG.P, M = ENG.M;
    for (const o of P.ents) {
      if (o.side !== "O" || !alive(o) || o === P.carrier) continue;
      if (o.eng) {
        const d = o.eng;
        if (!alive(d) || hyp(d.x - o.x, d.y - o.y) > 2) { o.eng = null; if (d.eng === o) d.eng = null; continue; }
        const nearC = P.carrier && hyp(P.carrier.x - d.x, P.carrier.y - d.y) < 1.4;
        const rate = clamp(0.22 + (d.p.tkl - o.p.blk) * 0.01 + (o.pos.startsWith("OL") ? 0 : 0.25), 0.05, 0.9) * (nearC ? 3 : 1);
        if (Math.random() < rate * dt) { o.eng = null; d.eng = null; d.beat = 1.1; o.stun = 0.35; }
        continue;
      }
      if (!o.blocker && !(o.user && (M.brutal || P.carrier !== P.qb))) continue;
      for (const d of P.ents) {
        if (d.side !== "D" || !alive(d) || d.eng || d.beat > 0) continue;
        if (hyp(d.x - o.x, d.y - o.y) < 1.0) {
          const sp = hyp(o.vx, o.vy);
          if (M.brutal && (o.user || sp > 5) && Math.random() < (o.user ? 0.7 : 0.18)) { launch(d, o.x, o.y, 7); R.pop(d.x, d.y, "PANCAKED!", "#5af"); SFX.hit(1); R.FX.shake = Math.max(R.FX.shake, 5); break; }
          o.eng = d; d.eng = o; SFX.hit(0.25); break;
        }
      }
    }
  }
  function ballStep(dt) {
    const P = ENG.P, b = P.ball, M = ENG.M, G = grav();
    if (b.st === "held" && b.h) { b.x = b.h.x + 0.3; b.y = b.h.y; b.z = b.h.z + 1.1; return; }
    if (b.st === "air") {
      b.t += dt; const u = Math.min(1, b.t / b.T);
      b.x = b.sx + (b.tx - b.sx) * u; b.y = b.sy + (b.ty - b.sy) * u; b.z = b.sz + (1.0 - b.sz) * u + 4 * b.peak * u * (1 - u);
      if (M.onFire || M.brutal && b.T > 1.2) R.FX.parts.push({ x: b.x, y: b.y, z: b.z, vx: 0, vy: 0, vz: 0, life: 0.3, col: M.onFire ? DATA.pick(["#ff5a00", "#ffd800"]) : "#fff", size: 1 });
      if (M.brutal && b.T > 1.1 && b.T - b.t < 0.5 && b.T - b.t > 0) { M.slow = 0.35; } else if (M.slow < 1 && !(M.brutal && b.T - b.t < 0.5)) M.slow = 1;
      if (u >= 1) { M.slow = 1; resolveCatch(); }
      return;
    }
    if (b.st === "dead" || b.st === "loose") {
      b.vz -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) * (M.brutal && b.st === "loose" ? 0.8 : 0.4); b.vx *= 0.7; b.vy *= 0.7; if (Math.abs(b.vz) < 0.5) b.vz = 0; }
      if (b.st !== "loose") return;
      b.t += dt;
      if (M.brutal) for (const e of P.ents) if (alive(e) && hyp(e.x - b.x, e.y - b.y) < 0.6 && b.t < 1.4 && Math.random() < 0.3) {
        const dx = b.x - e.x, dy = b.y - e.y, d = hyp(dx, dy) || 1; b.vx = dx / d * 9; b.vy = dy / d * 9; b.vz = 4; SFX.pop(); R.burst(b.x, b.y, 4, ["#fff", "#ffd800"], 3, 2, 0.3);
      }
      if (b.x < 0 || b.x > FW) return ENG.endPlay("oob", clamp(b.y, 10.5, 109.5), null, "FUMBLE OUT OF BOUNDS");
      if (b.t > 0.5 && b.z < 1.2) {
        const [e, d] = nearest(P.ents, b.x, b.y);
        if (e && d < 0.8) {
          if (e.side === "O") { b.st = "held"; b.h = e; P.carrier = e; e.pocket = false; ENG.tick(e.name + " RECOVERS"); R.pop(e.x, e.y, "RECOVERED!", "#5f5"); }
          else { ENG.tick(e.name + " RECOVERS THE FUMBLE"); ENG.endPlay("fumble", e.y, e); }
        }
      }
    }
  }
  function tackles() {
    const P = ENG.P, M = ENG.M, c = P.carrier;
    if (!c || c.state !== "ok" || P.ball.h !== c || c.dive) return;
    for (const d of P.ents) {
      if (d.side !== "D" || !alive(d) || d.eng || d.stun > 0 || d.tryT > 0) continue;
      const dist = hyp(d.x - c.x, d.y - c.y); if (dist > 0.85) continue;
      d.tryT = 0.6;
      if (c.inv > 0) { d.stun = 0.9; d.state = "down"; d.downT = 0.9; d.lie = 1.57; R.pop(d.x, d.y, M.brutal ? "ANKLES: BROKEN" : "MISSED!", "#5af"); if (M.brutal) R.burst(d.x, d.y, 10, ["#6a4a2a", "#3aa848"], 3, 1, 0.6); continue; }
      const impact = hyp(d.vx - c.vx, d.vy - c.vy);
      let pb = 0.08 + Math.max(0, c.p.str - d.p.tkl) / 250 + (c.stiff > 0 ? 0.55 : 0) + (c.boost > 0 ? 0.12 : 0) - (c.pocket ? 0.05 : 0);
      if (Math.random() < pb) {
        c.slow = 0.4;
        if (M.brutal && c.stiff > 0) { launch(d, c.x, c.y, 10, true); R.pop(d.x, d.y, "TO THE MOON!", "#ffd800"); SFX.stiff(); SFX.boom(0.6); R.FX.shake = 7; }
        else { d.state = "down"; d.downT = 1.1; d.lie = 1.57; R.pop(d.x, d.y, c.stiff > 0 ? "STIFF ARM!" : "BROKEN TACKLE!", "#5f5"); SFX.hit(0.5); }
        continue;
      }
      // tackled
      const fumP = (0.012 + (M.brutal && impact > 9 ? 0.04 : 0)) * (c.pocket ? 1.5 : 1);
      if (!c.pocket && Math.random() < fumP) {
        const b = P.ball; b.st = "loose"; b.h = null; b.t = 0; b.vx = rnd(-6, 6); b.vy = rnd(-4, 6); b.vz = 5; P.carrier = null;
        c.state = "down"; c.downT = 1.2; c.lie = 1.57; ENG.banner("FUMBLE!", "#ff2a2a"); quake(c.x, c.y, Math.min(12, impact)); SFX.bad(); ENG.stat(c.p.id).fum++;
        return;
      }
      const spot = c.y;
      if (M.brutal) { quake((c.x + d.x) / 2, (c.y + d.y) / 2, Math.min(12, 3 + impact), [d]); launch(c, d.x, d.y, Math.min(12, 3 + impact)); }
      else { c.state = "down"; c.downT = 5; c.lie = 1.57; quake(c.x, c.y, impact); }
      ENG.lastTackler = d;
      if (spot < 10) return ENG.endPlay("safety", spot, c);
      return ENG.endPlay(c.pocket && spot < M.los ? "sack" : "tackle", spot, c);
    }
  }
  function bounds() {
    const P = ENG.P, c = P.carrier;
    if (!c || c.state !== "ok" || P.ball.h !== c) return;
    if (c.y >= 110) return ENG.endPlay("td", c.y, c);
    if (c.x < 0 || c.x > FW) { if (c.y < 10) return ENG.endPlay("safety", c.y, c); return ENG.endPlay("oob", c.y, c); }
  }
  function chaos(dt) {
    const P = ENG.P, M = ENG.M;
    if (!M.brutal || !M.chaos || !P.live) return;
    P.chaosT -= dt; if (P.chaosT > 0) return;
    P.chaosT = rnd(2.5, 4.5);
    if (M.chaos === "LIGHTNING") {
      const pool = P.ents.filter(e => alive(e) && e !== P.carrier && (e.side === "D" || Math.random() < 0.3));
      const e = DATA.pick(pool); if (!e) return; R.bolt(e.x, e.y); SFX.zap(); quake(e.x, e.y, 8); launch(e, e.x + 0.1, e.y, 9); R.pop(e.x, e.y, "ZAPPED!", "#8af");
    } else if (M.chaos === "EARTHQUAKE") {
      R.FX.shake = 12; SFX.rumble(1.2); R.pop(P.ball.x, P.ball.y + 3, "AFTERSHOCK!", "#ff8a00");
      P.ents.forEach(e => { if (alive(e) && e !== P.carrier && Math.random() < 0.35) { e.state = "down"; e.downT = 0.8; e.lie = rnd(-1.6, 1.6); } else if (e === P.carrier) e.slow = 0.5; });
      for (let i = 0; i < 3; i++) R.crack(P.ball.x + rnd(-8, 8), P.ball.y + rnd(-4, 10), 6);
    }
  }
  return { setup, snap, step, throwTo, juke, stiff, dive, scramble, leadTarget, maxDist, openness, elig, quake, launch, last };
})();
