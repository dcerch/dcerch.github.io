/* Power Tower: level data + rules + solver. Shared by the browser game and the Node test (test/solve.js).
   Tower levels: `towers` is a list of towers (left to right); each is a string of room tokens, bottom floor first.
     H      Sir Bram's starting room          12     monster with power 12        B60  boss with power 60
     +5     potion (+5)       x2  sword (×2)       -6  spike trap (−6)            /2   cursed chest (÷2)
     K      key               S   shield (blocks the next trap or curse)         .    empty room
     P / C  princess / treasure goal (opens once every monster is beaten)
     L:...  locked door: needs a key (the key is used up)        a&b  several things in one room (applied left→right)
   A tower's bridge opens once every monster in the towers to its left is beaten. Win: beat every monster (or reach P/C).
   Numbers Dungeon levels: `grid` rows of space-separated tiles; walk to an adjacent tile, the tile you leave crumbles.
     H start  B60 boss/exit  e12 monster  +5 / -5 / x2 / /2 tiles  . plain floor  # hole */
"use strict";
(function () {
  const LEVELS = [
    // ---------------------------------------------------------------- Chapter 1 · Castle (1–10)
    { hero: 10, towers: ["H", "8 15"] },
    { hero: 10, towers: ["H", "6 22 13"] },
    { hero: 5, towers: ["H", "3 7", "4 B18"] },
    { hero: 6, towers: ["H +4", "9 5", "12 B32"] },
    { hero: 4, grid: [
      "#  B35 #",
      "e9 -6  +5",
      "+4 e7  e12",
      "e3 x2  -4",
      ".  H   e5"] },
    { hero: 8, towers: ["H x2", "5 12", "20 B70"] },
    { hero: 7, towers: ["H", "4 -6 9", "+5 13", "B37"] },
    { hero: 12, towers: ["H", "7 18 10", "x2 25", "B130 P"] },
    { hero: 9, towers: ["H +3", "5 -10 11", "x2 16 24", "30 B160"] },
    { hero: 6, grid: [
      "#   #   B130 #",
      "e14 -9  e25 +6",
      "x2  e12 /2  e30",
      "+5  e8  x2  e10",
      "e4  -3  +7  e6",
      "#   H   .   #"] },
    // ---------------------------------------------------------------- Chapter 2 · Ice Keep (11–20)
    { hero: 10, towers: ["H", "6 K 14", "L:+15 22", "B66"] },
    { hero: 12, towers: ["H", "/2&K 5 9", "L:x2 20 12", "B90"] },
    { hero: 9, towers: ["H S", "-8 7 15", "/2 12 x2", "26 -20 B120"] },
    { hero: 15, towers: ["H", "9 K 20 -12", "L:x2 22 S 40", "-25 B180 C"] },
    { hero: 8, grid: [
      "#   e40 B440 e60 #",
      "/2  e22 -15  e35 x2",
      "e18 +12 x2   /2  e28",
      "-8  e10 e14  +9  e20",
      "#   +6  H    e7  #"] },
    { hero: 11, towers: ["H +5", "/2&K 8 19", "L:x2 30 -10 14", "B110 P"] },
    { hero: 20, towers: ["H S /2", "12 25 -18 K", "L:x2 40 70 -30", "+30 B330"] },
    { hero: 14, towers: ["H", "/2&K 10 21", "L:x2 -15 33 S", "/2 48 x2 60 B660 P"] },
    { hero: 25, towers: ["H 18 -30 x2", "40 /2&K 55 30", "L:x2 70 -40 90 B870"] },
    { hero: 10, grid: [
      "#   e90 B860 e70 #",
      "x2  e45 /2   e55 -40",
      "e30 -20 x2   e25 /2",
      "+15 e12 e60  -10 e35",
      "e8  x2  -6   e15 +10",
      "#   e5  H    +4  #"] },
    // ---------------------------------------------------------------- Chapter 3 · Volcano Fortress (21–30)
    { hero: 30, towers: ["H 20 -25 45", "/2&K 70 x2", "L:x3 110 S B1300"] },
    { hero: 40, towers: ["H S", "25 -60 50 /2 K", "x2 90 140 L:+100", "-80 260 B1250 P"] },
    { hero: 18, towers: ["H /2&K 6", "12 25 -15 L:x2", "40 70 /2 x2", "130 -50 200 B1500"] },
    { hero: 50, towers: ["H 30 x2 -45 65", "/2&K S 120 -100", "L:x3 240 /2 300", "B4300 C"] },
    { hero: 12, grid: [
      "#    e260 B840 e220 #",
      "x2   -60  e130  /2   e150",
      "e70  x2   -40   e100 x2",
      "/2   e35  e80   -20  e60",
      "e20  +20  x2    e30  -10",
      "#    e14  H     e8   #"] },
    { hero: 35, towers: ["H K L:x2 20", "-40 50 /2&K 90", "S 60 L:x2 -100", "150 200 B2150 P"] },
    { hero: 60, towers: ["H 40 /2&K 75", "-70 L:x3 130 S", "x2 260 -150 /2 400", "B5200"] },
    { hero: 22, towers: ["H S 15 /2", "30 K L:+40 -60", "60 x2 100 /2&K", "180 -90 L:x3 B2250"] },
    { hero: 45, towers: ["H x2 30", "60 -50 /2&K 110", "S 85 L:x2 -200 240", "300 /2 B3100 C"] },
    { hero: 15, grid: [
      "#     e600 B3850 e500 #",
      "-200  x2   /2    x2   e350",
      "e220  e150 -120  e260 /2",
      "x2    -50  e90   x2   e140",
      "e60   e40  +30   e55  -25",
      "#     e20  H     e25  #"] },
    // ---------------------------------------------------------------- Chapter 4 · Shadow Spire (31–40)
    { hero: 40, towers: ["H /2&K 25", "55 -30 L:x2 100", "S 140 -120 /2", "260 x2 B2200 P"] },
    { hero: 30, towers: ["H S 20 -35", "/2&K 45 L:x2 80", "150 -100 x3 /2", "300 K L:+200 B4200"] },
    { hero: 70, towers: ["H K 50 L:x2", "-60 90 /2 /2&K 170", "S 230 -200 L:x3 -150", "420 600 B8200 C"] },
    { hero: 24, towers: ["H /2&K L:+30 16", "-20 34 x2 60 /2", "S 110 -90 x2 K", "190 L:x2 380 B5700 P"] },
    { hero: 32, grid: [
      "#     e900  B4900 e800  #",
      "x2    -300  /2    x2    e700",
      "e450  /2    e280  -150  e380",
      "-100  x2    e160  x2    /2",
      "e120  e50   -20   e60   e100",
      "#     e30   H     e35   #"] },
    { hero: 55, towers: ["H S 35 /2&K", "70 -50 L:x2 -90 140", "S 180 x2 /2 360", "-300 K L:x3 B8800 C"] },
    { hero: 28, towers: ["H /2&K 18 40", "-25 L:x2 70 S 110", "-60 /2 x2 210 K", "-150 L:+250 480 B4300 P"] },
    { hero: 80, towers: ["H x2 60 -70", "/2&K 110 L:x2 220", "S -180 300 x3 /2", "650 -400 K L:x2 B28100 C"] },
    { hero: 33, towers: ["H S /2&K 22 -30", "50 K L:x2 L:+60 95", "-80 x2 /2 190 S", "260 -200 x3 600 B13300 P"] },
    { hero: 22, grid: [
      "#      e1500 B13600 e1200 #",
      "x2     -500  /2    x2    e1000",
      "e600   /2    e420  -250  e750",
      "-150   x2    e260  x2    /2",
      "e180   e110  -60   e140  e200",
      "x2     e45   +30   e50   -35",
      "#      e25   H     e28   #"] },
  ];

  // ------------------------------------------------------------------ parsing
  function parseRoom(raw) {
    const r = { tok: raw, lock: false, e: 0, boss: false, add: 0, sub: 0, mul: 1, div: 1, key: 0, shield: 0, goal: null, hero: false };
    let tok = raw;
    if (tok.startsWith("L:")) { r.lock = true; tok = tok.slice(2); }
    for (const p of tok.split("&")) {
      if (p === "H") r.hero = true;
      else if (p === ".") { /* empty */ }
      else if (p === "K") r.key++;
      else if (p === "S") r.shield++;
      else if (p === "P" || p === "C") r.goal = p;
      else if (p[0] === "B") { r.e = +p.slice(1); r.boss = true; }
      else if (p[0] === "+") r.add = +p.slice(1);
      else if (p[0] === "-") r.sub = +p.slice(1);
      else if (p[0] === "x") r.mul = +p.slice(1);
      else if (p[0] === "/") r.div = +p.slice(1);
      else if (/^\d+$/.test(p)) r.e = +p;
      else throw new Error("bad room token " + raw);
    }
    return r;
  }
  function parseTile(t) {
    if (t === "#") return { k: "hole" };
    if (t === ".") return { k: "floor" };
    if (t === "H") return { k: "start" };
    if (t[0] === "B") return { k: "boss", v: +t.slice(1) };
    if (t[0] === "e") return { k: "enemy", v: +t.slice(1) };
    if (t[0] === "+") return { k: "add", v: +t.slice(1) };
    if (t[0] === "-") return { k: "sub", v: +t.slice(1) };
    if (t[0] === "x") return { k: "mul", v: +t.slice(1) };
    if (t[0] === "/") return { k: "div", v: +t.slice(1) };
    throw new Error("bad tile " + t);
  }
  // Build a fresh playable level object from an index or a raw level description.
  function build(n) {
    const src = typeof n === "object" ? n : LEVELS[n];
    if (src.grid) {
      const rows = src.grid.map(r => r.trim().split(/\s+/).map(parseTile));
      const cols = rows[0].length, cells = [];
      rows.forEach((row, y) => {
        if (row.length !== cols) throw new Error("ragged grid row " + y);
        row.forEach((c, x) => { c.x = x; c.y = y; c.i = cells.length; cells.push(c); });
      });
      return { type: "dungeon", hero: src.hero, cols, rows: rows.length, cells,
        start: cells.findIndex(c => c.k === "start"), boss: cells.findIndex(c => c.k === "boss") };
    }
    const rooms = [], towers = [];
    src.towers.forEach((t, ti) => {
      const list = t.trim().split(/\s+/).map(parseRoom);
      towers.push(list.map((r, fi) => { r.t = ti; r.f = fi; r.i = rooms.length; rooms.push(r); return r.i; }));
    });
    const L = { type: "tower", hero: src.hero, rooms, towers, start: rooms.findIndex(r => r.hero), goal: rooms.findIndex(r => r.goal), prefix: [] };
    let pre = 0;
    towers.forEach((ids, ti) => { L.prefix[ti] = pre; ids.forEach(i => { if (rooms[i].e) pre |= 1 << i; }); });
    L.enemyMask = pre;
    return L;
  }

  // ------------------------------------------------------------------ tower rules
  function initState(L) { return { mask: 1 << L.start, power: L.hero, keys: 0, shield: 0, at: L.start }; }
  function towerOpen(L, s, t) { return (s.mask & L.prefix[t]) === L.prefix[t]; }
  // why a room can't be entered (null = it can)
  function blocked(L, s, i) {
    const r = L.rooms[i];
    if (s.mask & (1 << i)) return "done";
    if (!towerOpen(L, s, r.t)) return "bridge";
    if (r.lock && s.keys < 1) return "lock";
    if (r.goal && (s.mask & L.enemyMask) !== L.enemyMask) return "cage";
    return null;
  }
  // Enter room i. Returns { s, ev, dead, win }; ev (events) drive the animation.
  function enter(L, s0, i) {
    const r = L.rooms[i], s = { mask: s0.mask | (1 << i), power: s0.power, keys: s0.keys, shield: s0.shield, at: i }, ev = [];
    let dead = null;
    if (r.lock) { s.keys--; ev.push({ k: "unlock" }); }
    if (r.e) {
      if (s.power > r.e) { ev.push({ k: "fight", v: r.e, from: s.power, to: s.power + r.e }); s.power += r.e; }
      else { ev.push({ k: "lose", v: r.e }); dead = "fight"; }
    }
    if (!dead && r.add) { ev.push({ k: "add", v: r.add, from: s.power, to: s.power + r.add }); s.power += r.add; }
    if (!dead && r.mul > 1) { ev.push({ k: "mul", v: r.mul, from: s.power, to: s.power * r.mul }); s.power *= r.mul; }
    if (!dead && r.sub) {
      if (s.shield > 0) { s.shield--; ev.push({ k: "blocked", v: r.sub, what: "sub" }); }
      else { const to = s.power - r.sub; ev.push({ k: "sub", v: r.sub, from: s.power, to: Math.max(0, to) }); s.power = Math.max(0, to); if (to <= 0) dead = "trap"; }
    }
    if (!dead && r.div > 1) {
      if (s.shield > 0) { s.shield--; ev.push({ k: "blocked", v: r.div, what: "div" }); }
      else { const to = Math.floor(s.power / r.div); ev.push({ k: "div", v: r.div, from: s.power, to }); s.power = to; if (to <= 0) dead = "trap"; }
    }
    if (!dead && r.key) { s.keys += r.key; ev.push({ k: "key" }); }
    if (!dead && r.shield) { s.shield += r.shield; ev.push({ k: "shield" }); }
    if (!dead && r.goal) ev.push({ k: "goal", v: r.goal });
    const win = !dead && (L.goal >= 0 ? i === L.goal : (s.mask & L.enemyMask) === L.enemyMask);
    return { s, ev, dead, win };
  }
  function options(L, s) { const o = []; for (let i = 0; i < L.rooms.length; i++) if (!blocked(L, s, i)) o.push(i); return o; }

  // ------------------------------------------------------------------ dungeon rules (gone = crumbled tiles, as a 2^i sum: grids can exceed 32 tiles)
  const bit = i => 2 ** i;
  const has = (m, i) => Math.floor(m / bit(i)) % 2 === 1;
  function dInit(D) { return { at: D.start, power: D.hero, gone: bit(D.start) }; }
  function dNeighbours(D, at) {
    const c = D.cells[at], out = [];
    [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([dx, dy]) => {
      const x = c.x + dx, y = c.y + dy;
      if (x < 0 || y < 0 || x >= D.cols || y >= D.rows) return;
      const n = D.cells[y * D.cols + x]; if (n.k !== "hole") out.push(n.i);
    });
    return out;
  }
  function dOptions(D, s) { return dNeighbours(D, s.at).filter(i => !has(s.gone, i)); }
  function dEnter(D, s0, i) {
    const c = D.cells[i], p = s0.power, s = { at: i, power: p, gone: s0.gone + bit(i) };
    let dead = null, ev, win = false;
    if (c.k === "enemy" || c.k === "boss") {
      if (p > c.v) { s.power = p + c.v; ev = { k: "fight", v: c.v, from: p, to: s.power }; win = c.k === "boss"; }
      else { dead = "fight"; ev = { k: "lose", v: c.v }; }
    } else if (c.k === "add") { s.power = p + c.v; ev = { k: "add", v: c.v, from: p, to: s.power }; }
    else if (c.k === "mul") { s.power = p * c.v; ev = { k: "mul", v: c.v, from: p, to: s.power }; }
    else if (c.k === "sub") { s.power = Math.max(0, p - c.v); ev = { k: "sub", v: c.v, from: p, to: s.power }; if (p - c.v <= 0) dead = "trap"; }
    else if (c.k === "div") { s.power = Math.floor(p / c.v); ev = { k: "div", v: c.v, from: p, to: s.power }; if (s.power <= 0) dead = "trap"; }
    else ev = { k: "step" };
    return { s, ev: [ev], dead, win };
  }

  // ------------------------------------------------------------------ solver
  // { ok, best, path, states }: best = the highest power you can finish a level with.
  function solve(n, limit = 4e6) {
    const L = typeof n === "object" && n.type ? n : build(n);
    return L.type === "tower" ? solveTower(L, limit) : solveDungeon(L, limit);
  }
  function solveTower(L, limit) {
    let layer = new Map(), best = -1, bestPath = null, states = 0;
    const s0 = initState(L);
    layer.set(s0.mask * 8, { s: s0, path: [] });
    while (layer.size && states < limit) {
      const next = new Map();
      for (const { s, path } of layer.values()) {
        for (const i of options(L, s)) {
          states++;
          const r = enter(L, s, i);
          if (r.dead) continue;
          if (r.win) { if (r.s.power > best) { best = r.s.power; bestPath = path.concat(i); } continue; }
          const key = r.s.mask * 8 + Math.min(7, r.s.shield), prev = next.get(key);
          if (!prev || prev.s.power < r.s.power) next.set(key, { s: r.s, path: path.concat(i) });
        }
      }
      layer = next;
    }
    return { ok: best > 0, best, path: bestPath, states };
  }
  function solveDungeon(D, limit) {
    let best = -1, bestPath = null, states = 0;
    const memo = new Map();
    (function dfs(s, path) {
      if (states++ > limit) return;
      const key = s.gone * 64 + s.at, m = memo.get(key);
      if (m !== undefined && m >= s.power) return;
      memo.set(key, s.power);
      for (const i of dOptions(D, s)) {
        const r = dEnter(D, s, i);
        if (r.dead) continue;
        if (r.win) { if (r.s.power > best) { best = r.s.power; bestPath = path.concat(i); } continue; }
        if (D.cells[i].k === "boss") continue;
        dfs(r.s, path.concat(i));
      }
    })(dInit(D), []);
    return { ok: best > 0, best, path: bestPath, states };
  }
  // The ad player: always charge the biggest number in reach.
  function naive(n) {
    const L = typeof n === "object" && n.type ? n : build(n);
    if (L.type === "tower") {
      let s = initState(L);
      for (;;) {
        const o = options(L, s); if (!o.length) return { ok: false, why: "stuck" };
        const val = i => { const r = L.rooms[i]; return r.e ? 1e6 + r.e : Math.max(r.add, r.sub, r.mul, r.div); };
        o.sort((a, b) => val(b) - val(a));
        const r = enter(L, s, o[0]); if (r.dead) return { ok: false, why: r.dead }; if (r.win) return { ok: true, power: r.s.power }; s = r.s;
      }
    }
    let s = dInit(L);
    for (;;) {
      const o = dOptions(L, s); if (!o.length) return { ok: false, why: "stuck" };
      o.sort((a, b) => (L.cells[b].v || 0) - (L.cells[a].v || 0));
      const r = dEnter(L, s, o[0]); if (r.dead) return { ok: false, why: r.dead }; if (r.win) return { ok: true, power: r.s.power }; s = r.s;
    }
  }
  // stars: 3 = the best possible power, 2 = at least 60% of it
  function stars(best, power) { return power >= best ? 3 : power >= Math.ceil(best * 0.6) ? 2 : 1; }

  const API = { LEVELS, build, parseRoom, initState, towerOpen, blocked, enter, options, dInit, dNeighbours, dOptions, dEnter, solve, naive, stars };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else window.TowerLevels = API;
})();
